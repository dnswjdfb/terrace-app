import { Router } from "express";
import * as z from "zod";
import { requireUser } from "../../auth/middleware";
import { PRINT_NAME_PRICE, PRINT_NUMBER_PRICE } from "../../config/pricing";
import { prisma } from "../../db/prisma";
import { KitType, type Prisma } from "../../generated/prisma/client";
import { HttpError, parse } from "../../lib/http";
import { basePrice, clubDetailDto, imageDto, playerDto, productSummaryDto } from "./dto";

export const productRoutes = Router();

const ListQuery = z.object({
  league: z.string().max(50).optional(),
  club: z.string().max(50).optional(),
  kit: z.enum(["home", "away", "third"]).optional(),
  sort: z.enum(["price-asc", "price-desc", "newest"]).optional(),
  sale: z.literal("1").optional(),
  /** 1: 레트로(1990~2010)만, 0: 이번 시즌만 */
  retro: z.enum(["0", "1"]).optional(),
  /** 1: 지난 시즌(25/26)만 */
  last: z.literal("1").optional(),
});

/** 이번 시즌 */
export const CURRENT_SEASON = "26/27";
/** 지난 시즌. 이번 시즌·지난 시즌이 아닌 상품은 레트로 유니폼 */
export const LAST_SEASON = "25/26";

/** GET /api/products?league=serie-a&club=arsenal&kit=home&sort=price-asc&sale=1 */
productRoutes.get("/", async (req, res) => {
  const q = ListQuery.safeParse(req.query);
  const { league, club, kit, sort, sale, retro, last } = q.success ? q.data : {}; // 잘못된 필터는 무시하고 전체 목록

  const where: Prisma.ProductWhereInput = {
    status: "ACTIVE",
    ...(club ? { club: { slug: club } } : league ? { club: { league: { slug: league } } } : {}),
    ...(kit && { kitType: kit.toUpperCase() as KitType }),
    ...(sale && { salePrice: { not: null } }),
    // 레트로는 레트로 목록(retro=1)에서만 보인다. 기본 목록(클럽·리그·전체)은 이번 시즌 + 지난 시즌
    season:
      retro === "1"
        ? { notIn: [CURRENT_SEASON, LAST_SEASON] }
        : retro === "0"
          ? CURRENT_SEASON
          : last
            ? LAST_SEASON
            : { in: [CURRENT_SEASON, LAST_SEASON] },
  };
  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    sort === "price-asc"
      ? [{ price: "asc" }]
      : sort === "price-desc"
        ? [{ price: "desc" }]
        : sort === "newest"
          ? [{ createdAt: "desc" }]
          : [{ club: { sortOrder: "asc" } }, { createdAt: "asc" }, { kitType: "asc" }];

  const products = await prisma.product.findMany({
    where,
    orderBy,
    include: { club: { include: { league: true } }, images: { orderBy: { sortOrder: "asc" }, take: 1 } },
  });

  // 가격 정렬은 할인가를 반영해서 한 번 더 정렬
  const items = products.map(productSummaryDto);
  if (sort === "price-asc") items.sort((a, b) => (a.salePrice ?? a.price) - (b.salePrice ?? b.price));
  if (sort === "price-desc") items.sort((a, b) => (b.salePrice ?? b.price) - (a.salePrice ?? a.price));

  res.json({ items, total: items.length });
});

/** GET /api/products/:slug  상세 + 옵션별 가격·재고 + 리뷰 요약 + 마킹용 선수 명단 */
productRoutes.get("/:slug", async (req, res) => {
  const product = await prisma.product.findUnique({
    where: { slug: req.params.slug },
    include: {
      club: { include: { league: true, players: { orderBy: { number: "asc" } } } },
      images: { orderBy: { sortOrder: "asc" } },
      variants: true,
    },
  });
  if (!product || product.status !== "ACTIVE") throw new HttpError(404, "상품을 찾을 수 없어요.");

  const rating = await prisma.review.aggregate({
    where: { productId: product.id },
    _avg: { rating: true },
    _count: true,
  });

  const sizeOrder = ["S", "M", "L", "XL", "XXL"];
  const variants = product.variants
    .toSorted((a, b) => a.edition.localeCompare(b.edition) || sizeOrder.indexOf(a.size) - sizeOrder.indexOf(b.size))
    .map((v) => ({
      id: v.id,
      size: v.size,
      edition: v.edition,
      price: basePrice(product) + v.priceDelta,
      stock: v.stock,
    }));

  res.json({
    ...productSummaryDto(product),
    description: product.description,
    club: clubDetailDto(product.club),
    images: product.images.map(imageDto),
    variants,
    printPrice: { name: PRINT_NAME_PRICE, number: PRINT_NUMBER_PRICE },
    // 레트로 유니폼은 그 시절 명단이 없으니 직접 입력만 받는다
    players: product.season === CURRENT_SEASON ? product.club.players.map(playerDto) : [],
    rating: { average: rating._avg.rating ?? 0, count: rating._count },
  });
});

/** GET /api/products/:slug/reviews */
productRoutes.get("/:slug/reviews", async (req, res) => {
  const reviews = await prisma.review.findMany({
    where: { product: { slug: req.params.slug } },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { user: { select: { name: true } } },
  });
  res.json({
    items: reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      fit: r.fit,
      content: r.content,
      createdAt: r.createdAt,
      // 이름 일부만 공개: 홍길동 → 홍*동
      author: r.user.name.length > 2 ? `${r.user.name[0]}${"*".repeat(r.user.name.length - 2)}${r.user.name.at(-1)}` : `${r.user.name[0]}*`,
    })),
  });
});

const ReviewSchema = z.object({
  rating: z.int().min(1).max(5),
  fit: z.enum(["SMALL", "TRUE_TO_SIZE", "LARGE"]),
  content: z.string().trim().min(10, { error: "10자 이상 써 주세요." }).max(1000),
});

/** POST /api/products/:slug/reviews  결제 완료한 상품만 작성 가능 */
productRoutes.post("/:slug/reviews", async (req, res) => {
  const user = requireUser(req);
  const data = parse(ReviewSchema, req.body);
  const product = await prisma.product.findUnique({ where: { slug: req.params.slug } });
  if (!product) throw new HttpError(404, "상품을 찾을 수 없어요.");

  const purchased = await prisma.orderItem.findFirst({
    where: {
      productSlug: product.slug,
      order: { userId: user.id, status: { in: ["PAID", "PREPARING", "SHIPPING", "DELIVERED"] } },
    },
  });
  if (!purchased) throw new HttpError(403, "구매한 상품만 리뷰를 쓸 수 있어요.");

  const exists = await prisma.review.findUnique({
    where: { userId_productId: { userId: user.id, productId: product.id } },
  });
  if (exists) throw new HttpError(409, "이미 리뷰를 작성했어요.");

  const review = await prisma.review.create({ data: { ...data, userId: user.id, productId: product.id } });
  res.status(201).json({ id: review.id });
});
