import { Router } from "express";
import * as z from "zod";
import { prisma } from "../../db/prisma";
import type { KitType, Prisma } from "../../generated/prisma/client";
import { clubDto, playerDto, productSummaryDto } from "../products/dto";
import { CURRENT_SEASON, LAST_SEASON } from "../products/routes";

export const searchRoutes = Router();

const Query = z.object({ q: z.string().trim().min(1).max(60) });

/** 검색어 중 종류·시대를 뜻하는 말 */
const KIT_WORDS: Record<string, KitType> = { home: "HOME", 홈: "HOME", away: "AWAY", 어웨이: "AWAY", third: "THIRD", 서드: "THIRD" };
const RETRO_WORDS = new Set(["retro", "레트로", "클래식", "classic", "빈티지", "vintage"]);
const LAST_WORDS = new Set(["지난시즌", "지난", "작년", "last"]);
/** 뜻 없이 붙는 말은 건너뛴다 ("지난 시즌 유니폼") */
const SKIP_WORDS = new Set(["시즌", "season", "유니폼", "jersey", "shirt", "kit"]);

/**
 * GET /api/search?q=아스널 홈 | 레알 레트로 | mbappe | 98/99
 * 상품: 낱말마다 클럽 이름(영문·한글·약칭)·상품명·시즌 중 하나에 맞아야 한다 (낱말끼리는 AND).
 * 선수: 이름·등판 표기에 검색어가 들어가면 그 선수 + 소속 클럽 이번 시즌 홈 유니폼 (마킹 바로가기).
 * MySQL 기본 정렬 규칙이 대소문자·악센트를 무시해서 "mbappe" 로 "Mbappé" 가 찾아진다.
 */
searchRoutes.get("/", async (req, res) => {
  const parsed = Query.safeParse(req.query);
  if (!parsed.success) {
    res.json({ products: [], players: [] });
    return;
  }
  const q = parsed.data.q;
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);

  const and: Prisma.ProductWhereInput[] = [];
  for (const w of words) {
    if (SKIP_WORDS.has(w)) continue;
    if (KIT_WORDS[w]) and.push({ kitType: KIT_WORDS[w] });
    else if (RETRO_WORDS.has(w)) and.push({ season: { notIn: [CURRENT_SEASON, LAST_SEASON] } });
    else if (LAST_WORDS.has(w)) and.push({ season: LAST_SEASON });
    else
      and.push({
        OR: [
          { name: { contains: w } },
          { season: { contains: w } },
          { club: { name: { contains: w } } },
          { club: { nameKo: { contains: w } } },
          { club: { shortName: { contains: w } } },
          { club: { slug: { contains: w } } },
        ],
      });
  }

  const [products, players] = await Promise.all([
    prisma.product.findMany({
      where: { status: "ACTIVE", AND: and },
      orderBy: [{ createdAt: "asc" }, { club: { sortOrder: "asc" } }, { kitType: "asc" }],
      take: 48,
      include: { club: { include: { league: true } }, images: { orderBy: { sortOrder: "asc" }, take: 1 } },
    }),
    q.length >= 2
      ? prisma.player.findMany({
          where: { OR: [{ name: { contains: q } }, { printName: { contains: q } }] },
          take: 12,
          orderBy: [{ number: "asc" }],
          include: {
            club: {
              include: {
                products: {
                  where: { kitType: "HOME", season: CURRENT_SEASON, status: "ACTIVE" },
                  include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
                },
              },
            },
          },
        })
      : [],
  ]);

  res.json({
    products: products.map(productSummaryDto),
    players: players.flatMap((p) => {
      const product = p.club.products[0];
      if (!product) return [];
      return [{ player: playerDto(p), club: clubDto(p.club), product: { slug: product.slug, image: product.images[0]?.url ?? null } }];
    }),
  });
});
