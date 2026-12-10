import { Router } from "express";
import { prisma } from "../../db/prisma";
import { HttpError } from "../../lib/http";
import { clubDetailDto, clubDto, leagueDto, playerDto } from "../products/dto";

export const clubRoutes = Router();
export const leagueRoutes = Router();

/** GET /api/leagues  리그 목록 + 리그별 클럽 (상단 메뉴용) */
leagueRoutes.get("/", async (_req, res) => {
  const leagues = await prisma.league.findMany({
    orderBy: { sortOrder: "asc" },
    include: { clubs: { orderBy: { name: "asc" } } },
  });
  res.json({ items: leagues.map(leagueDto) });
});

/** GET /api/leagues/:slug */
leagueRoutes.get("/:slug", async (req, res) => {
  const league = await prisma.league.findUnique({
    where: { slug: req.params.slug },
    include: { clubs: { orderBy: { name: "asc" } } },
  });
  if (!league) throw new HttpError(404, "리그를 찾을 수 없어요.");
  res.json(leagueDto(league));
});

/** GET /api/clubs  전체 클럽 (테마 색 CSS용) */
clubRoutes.get("/", async (_req, res) => {
  const clubs = await prisma.club.findMany({ orderBy: { sortOrder: "asc" }, include: { league: true } });
  res.json({ items: clubs.map(clubDto) });
});

/** GET /api/clubs/:slug  클럽 페이지 (배너 사진 포함) */
clubRoutes.get("/:slug", async (req, res) => {
  const club = await prisma.club.findUnique({ where: { slug: req.params.slug }, include: { league: true } });
  if (!club) throw new HttpError(404, "클럽을 찾을 수 없어요.");
  res.json(clubDetailDto(club));
});

export const playerRoutes = Router();

/** 홈 화면 "인기 선수 마킹"에 보여 줄 클럽 (각 클럽의 10번 → 7번 → 9번 선수) */
const FEATURED_CLUBS = [
  "real-madrid", "barcelona", "arsenal", "liverpool", "man-city", "man-utd",
  "chelsea", "tottenham", "inter", "milan", "juventus", "napoli", "atletico", "newcastle",
];
const FEATURED_NUMBERS = [10, 7, 9];

/** GET /api/players/featured  클럽별 대표 선수 + 홈 유니폼 (마킹 바로 담기용) */
playerRoutes.get("/featured", async (_req, res) => {
  const clubs = await prisma.club.findMany({
    where: { slug: { in: FEATURED_CLUBS } },
    include: {
      players: { where: { number: { in: FEATURED_NUMBERS } } },
      products: { where: { kitType: "HOME", status: "ACTIVE", season: "26/27" }, include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } },
    },
  });
  const items = FEATURED_CLUBS.flatMap((slug) => {
    const c = clubs.find((x) => x.slug === slug);
    const product = c?.products[0];
    const player = FEATURED_NUMBERS.map((n) => c?.players.find((p) => p.number === n)).find(Boolean);
    if (!c || !product || !player) return [];
    return [{
      club: clubDto(c),
      player: playerDto(player),
      product: { slug: product.slug, kit: [product.pattern.toLowerCase(), product.primaryColor, product.secondaryColor, product.trimColor], price: product.salePrice ?? product.price, image: product.images[0]?.url ?? null },
    }];
  });
  res.json({ items });
});
