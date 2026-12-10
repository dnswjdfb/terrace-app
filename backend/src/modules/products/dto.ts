import type { Club, League, Player, Product, ProductImage } from "../../generated/prisma/client";

// 프론트로 보내는 응답 모양. 프론트의 src/lib/api/types.ts 와 맞춘다.

type PhotoColumns = Pick<Club, "photoUrl" | "photoAlt" | "photoCredit" | "photoLicense" | "photoSource">;

/** 배너 사진 + 출처 (자유 라이선스 사진이라 출처를 꼭 함께 보여 준다) */
export function photoDto(p: PhotoColumns) {
  if (!p.photoUrl) return null;
  return {
    url: p.photoUrl,
    alt: p.photoAlt ?? "",
    credit: p.photoCredit ?? "",
    license: p.photoLicense ?? "",
    source: p.photoSource ?? "",
  };
}

export function clubDto(c: Club & { league?: League }) {
  return {
    slug: c.slug,
    name: c.name,
    nameKo: c.nameKo,
    short: c.shortName,
    brand: c.brandColor,
    accent: c.accentColor,
    crest: c.crestUrl,
    ...(c.league && { league: c.league.slug }),
  };
}

/** 클럽 페이지용: 리그와 배너 사진까지 */
export function clubDetailDto(c: Club & { league: League }) {
  return {
    ...clubDto(c),
    symbol: c.symbol,
    photo: photoDto(c),
    leagueInfo: { slug: c.league.slug, name: c.league.name, nameKo: c.league.nameKo },
  };
}

export function leagueDto(l: League & { clubs?: Club[] }) {
  return {
    slug: l.slug,
    name: l.name,
    nameKo: l.nameKo,
    country: l.country,
    photo: photoDto(l),
    ...(l.clubs && { clubs: l.clubs.map((c) => clubDto({ ...c, league: l })) }),
  };
}

/** 마킹 바로 선택용 선수 */
export function playerDto(p: Player) {
  return { number: p.number, name: p.name, printName: p.printName, position: p.position, captain: p.captain };
}

export function imageDto(i: ProductImage) {
  return { url: i.url, alt: i.alt, credit: i.credit };
}

type ProductWithRelations = Product & { club: Club & { league?: League }; images?: ProductImage[] };

export function productSummaryDto(p: ProductWithRelations) {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    season: p.season,
    kitType: p.kitType.toLowerCase() as "home" | "away" | "third",
    kit: [p.pattern.toLowerCase(), p.primaryColor, p.secondaryColor, p.trimColor] as const,
    price: p.price,
    salePrice: p.salePrice,
    club: clubDto(p.club),
    image: p.images?.[0] ? imageDto(p.images[0]) : null,
  };
}

/** 판매가(레플리카 기준): 할인가가 있으면 할인가 */
export const basePrice = (p: Pick<Product, "price" | "salePrice">) => p.salePrice ?? p.price;
