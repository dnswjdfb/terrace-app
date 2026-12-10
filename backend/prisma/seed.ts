// 초기 데이터: 3개 리그, 60개 클럽, 클럽별 홈·어웨이·서드 유니폼, 사이즈·버전별 재고, 상품·배너 사진, 쿠폰
// 실행: npm run db:seed  (여러 번 실행해도 중복되지 않는다. 이미 있는 재고는 건드리지 않는다)
//
// 사진 파일은 미리 만들어 둔다 (frontend/public 아래에 저장됨)
//   npx tsx scripts/generate-product-images.ts 상품 사진 180장
//   npx tsx scripts/fetch-club-photos.ts       리그·클럽 배너 사진 → prisma/data/photos.json
//   npx tsx scripts/fetch-club-crests.ts       클럽 엠블럼 (로컬 전용) → prisma/data/crests.json
//   npx tsx scripts/fetch-squads.ts            1군 선수 명단 (마킹 선택용) → prisma/data/squads.json
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { prisma } from "../src/db/prisma";
import { AUTHENTIC_EXTRA } from "../src/config/pricing";
import type { Edition, KitType, Size } from "../src/generated/prisma/client";
import { CLUBS, LEAGUES, type Kit } from "./data/catalog";
import { PRODUCT_PHOTO_CREDIT } from "./data/credits";

type Photo = { url: string; alt: string; credit: string; license: string; source: string };
const PHOTOS_FILE = fileURLToPath(new URL("./data/photos.json", import.meta.url));
const photos: Record<string, Photo> = existsSync(PHOTOS_FILE) ? JSON.parse(readFileSync(PHOTOS_FILE, "utf8")) : {};
// 엠블럼 (scripts/fetch-club-crests.ts 가 만든 목록. 파일이 없으면 엠블럼 없이 진행)
const CRESTS_FILE = fileURLToPath(new URL("./data/crests.json", import.meta.url));
const crests: Record<string, string> = existsSync(CRESTS_FILE) ? JSON.parse(readFileSync(CRESTS_FILE, "utf8")) : {};
// 직접 넣은 실제 상품 사진 (scripts/import-kit-photos.ts). 없는 상품은 합성 사진을 쓴다
const KITS_FILE = fileURLToPath(new URL("./data/kits.json", import.meta.url));
const kitPhotos: Record<string, { url: string }> = existsSync(KITS_FILE) ? JSON.parse(readFileSync(KITS_FILE, "utf8")) : {};
// 레트로 유니폼 1990~2010 (scripts/import-retro.ts). 옷만 찍은 흰 바탕 사진, 레플리카만 판다
const RETRO_FILE = fileURLToPath(new URL("./data/retro.json", import.meta.url));
type Retro = { slug: string; club: string; kitType: KitType; season: string; title: string; url: string; source: string; color: string };
const retroKits: Retro[] = existsSync(RETRO_FILE) ? JSON.parse(readFileSync(RETRO_FILE, "utf8")) : [];
const RETRO_PRICE = 119_000;
// 지난 시즌(25/26) 유니폼은 정가 그대로 두고 시즌 오프 할인가를 붙인다
const LAST_SEASON = "25/26";
const LAST_SALE: Record<KitType, number> = { HOME: 99_000, AWAY: 99_000, THIRD: 89_000 };
// 1군 선수 명단 (scripts/fetch-squads.ts). 마킹을 선수로 바로 고를 때 쓴다
type SquadPlayer = { number: number; name: string; printName: string; position: "GK" | "DF" | "MF" | "FW"; captain: boolean };
const SQUADS_FILE = fileURLToPath(new URL("./data/squads.json", import.meta.url));
const squads: Record<string, SquadPlayer[]> = existsSync(SQUADS_FILE) ? JSON.parse(readFileSync(SQUADS_FILE, "utf8")) : {};

function photoFields(key: string) {
  const p = photos[key];
  return {
    photoUrl: p?.url ?? null,
    photoAlt: p?.alt ?? null,
    photoCredit: p?.credit ?? null,
    photoLicense: p?.license ?? null,
    photoSource: p?.source ?? null,
  };
}

const SEASON = "26/27";
const KIT_LABEL: Record<KitType, string> = { HOME: "홈", AWAY: "어웨이", THIRD: "서드" };
/** 레플리카 정가 */
const PRICE: Record<KitType, number> = { HOME: 139_000, AWAY: 139_000, THIRD: 129_000 };
/** 시즌 할인 중인 상품 */
const ON_SALE: Record<string, number> = {
  "chelsea-third-2627": 99_000,
  "everton-third-2627": 99_000,
  "fulham-third-2627": 99_000,
  "juventus-away-2627": 109_000,
  "genoa-third-2627": 89_000,
  "valencia-third-2627": 99_000,
  "girona-away-2627": 109_000,
};
const SIZES: Size[] = ["S", "M", "L", "XL", "XXL"];
const EDITIONS: Edition[] = ["REPLICA", "AUTHENTIC"];

/** 매번 같은 결과가 나오는 가짜 재고 (일부는 품절) */
function stockFor(sku: string, size: Size, edition: Edition) {
  let h = 0;
  for (const ch of sku) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const base = edition === "REPLICA" ? 30 : 12;
  const sizeFactor = { S: 0.6, M: 1, L: 1, XL: 0.7, XXL: 0.3 }[size];
  const n = Math.round(((h % 100) / 100) * base * sizeFactor);
  return h % 13 === 0 ? 0 : n;
}

function description(nameKo: string, kitType: KitType) {
  const label = KIT_LABEL[kitType];
  return [
    `${nameKo}의 ${SEASON} 시즌 ${label} 유니폼입니다.`,
    "레플리카는 일상에서 입기 좋은 여유 있는 핏, 어센틱은 선수가 경기에서 입는 것과 같은 슬림 핏과 경량 소재입니다.",
    "이름과 등번호 마킹을 추가할 수 있습니다. (영문 12자 이내, 1~99번)",
  ].join("\n");
}

async function main() {
  const leagueIds = new Map<string, string>();
  for (const [i, l] of LEAGUES.entries()) {
    const data = { name: l.name, nameKo: l.nameKo, country: l.country, sortOrder: i, ...photoFields(`league:${l.slug}`) };
    const league = await prisma.league.upsert({ where: { slug: l.slug }, create: { slug: l.slug, ...data }, update: data });
    leagueIds.set(l.slug, league.id);
  }

  for (const [i, c] of CLUBS.entries()) {
    const data = {
      leagueId: leagueIds.get(c.league)!,
      name: c.name,
      nameKo: c.nameKo,
      shortName: c.short,
      brandColor: c.brand,
      accentColor: c.accent,
      sortOrder: i,
      symbol: c.symbol,
      crestUrl: crests[c.slug] ?? null,
      ...photoFields(`club:${c.slug}`),
    };
    const club = await prisma.club.upsert({ where: { slug: c.slug }, create: { slug: c.slug, ...data }, update: data });

    // 선수 명단은 매번 새로 넣는다 (이적·번호 변경 반영)
    const squad = squads[c.slug] ?? [];
    await prisma.player.deleteMany({ where: { clubId: club.id } });
    if (squad.length) {
      await prisma.player.createMany({ data: squad.map((pl) => ({ clubId: club.id, ...pl })), skipDuplicates: true });
    }

    const kits: [KitType, Kit][] = [["HOME", c.home], ["AWAY", c.away], ["THIRD", c.third]];
    for (const [kitType, [pattern, primaryColor, secondaryColor, trimColor]] of kits) {
      const productSlug = `${c.slug}-${kitType.toLowerCase()}-2627`;
      const name = `${c.nameKo} ${SEASON} ${KIT_LABEL[kitType]} 유니폼`;
      const data = {
        clubId: club.id,
        season: SEASON,
        kitType,
        name,
        description: description(c.nameKo, kitType),
        pattern,
        primaryColor,
        secondaryColor,
        trimColor,
        price: PRICE[kitType],
        salePrice: ON_SALE[productSlug] ?? null,
      };
      const product = await prisma.product.upsert({
        where: { slug: productSlug },
        create: { slug: productSlug, ...data },
        update: data,
      });

      // 상품 사진: 직접 넣은 실제 사진이 있으면 그것, 없으면 scripts/generate-product-images.ts 가 만든 합성 사진
      const real = kitPhotos[productSlug];
      await prisma.productImage.deleteMany({ where: { productId: product.id } });
      await prisma.productImage.create({
        data: real
          ? { productId: product.id, url: real.url, alt: name, credit: null, sortOrder: 0 }
          : { productId: product.id, url: `/products/${productSlug}.jpg`, alt: name, credit: PRODUCT_PHOTO_CREDIT, sortOrder: 0 },
      });

      for (const edition of EDITIONS) {
        for (const size of SIZES) {
          const sku = `${c.short}-${SEASON.replace("/", "")}-${kitType[0]}-${edition[0]}-${size}`;
          const priceDelta = edition === "AUTHENTIC" ? AUTHENTIC_EXTRA : 0;
          await prisma.productVariant.upsert({
            where: { sku },
            create: { sku, productId: product.id, size, edition, priceDelta, stock: stockFor(sku, size, edition) },
            update: { priceDelta }, // 재고는 운영 중 바뀌므로 다시 덮어쓰지 않는다
          });
        }
      }
    }
  }

  for (const r of retroKits) {
    const club = await prisma.club.findUnique({ where: { slug: r.club } });
    if (!club) continue;
    const last = r.season === LAST_SEASON;
    const name = `${club.nameKo} ${r.season} ${KIT_LABEL[r.kitType]} ${last ? "유니폼" : "레트로 유니폼"}`;
    const data = {
      clubId: club.id,
      season: r.season,
      kitType: r.kitType,
      name,
      description: last
        ? `${club.nameKo}의 지난 시즌(${r.season}) ${KIT_LABEL[r.kitType]} 유니폼입니다. 시즌 오프 할인 중.`
        : `${club.nameKo}의 ${r.season} 시즌 ${KIT_LABEL[r.kitType]} 유니폼을 그대로 되살린 레트로 레플리카입니다.`,
      pattern: "SOLID" as const,
      primaryColor: r.color,
      secondaryColor: r.color,
      trimColor: "#FFFFFF",
      price: last ? PRICE[r.kitType] : RETRO_PRICE,
      salePrice: last ? LAST_SALE[r.kitType] : null,
    };
    const product = await prisma.product.upsert({ where: { slug: r.slug }, create: { slug: r.slug, ...data }, update: data });
    await prisma.productImage.deleteMany({ where: { productId: product.id } });
    await prisma.productImage.create({ data: { productId: product.id, url: r.url, alt: name, credit: null, sortOrder: 0 } });
    for (const size of SIZES) {
      const sku = `${club.shortName}-${r.season.replace("/", "")}-${r.kitType[0]}-R-${size}`;
      await prisma.productVariant.upsert({
        where: { sku },
        create: { sku, productId: product.id, size, edition: "REPLICA", priceDelta: 0, stock: stockFor(sku, size, "REPLICA") },
        update: {},
      });
    }
  }

  const year = new Date().getFullYear();
  const coupons = [
    { code: "WELCOME10", name: "신규 가입 10% 할인", type: "PERCENT" as const, value: 10, minOrderAmount: 50_000, maxDiscount: 20_000 },
    { code: "TERRACE5000", name: "5,000원 할인", type: "FIXED" as const, value: 5_000, minOrderAmount: 100_000, maxDiscount: null },
  ];
  for (const c of coupons) {
    const data = { ...c, startsAt: new Date(`${year}-01-01T00:00:00Z`), endsAt: new Date(`${year + 1}-12-31T23:59:59Z`) };
    await prisma.coupon.upsert({ where: { code: c.code }, create: data, update: data });
  }

  const [leagues, clubs, products, variants, withPhoto, players] = await Promise.all([
    prisma.league.count(),
    prisma.club.count(),
    prisma.product.count(),
    prisma.productVariant.count(),
    prisma.club.count({ where: { photoUrl: { not: null } } }),
    prisma.player.count(),
  ]);
  console.log(
    `시드 완료: 리그 ${leagues}개, 클럽 ${clubs}개 (배너 사진 ${withPhoto}개), 상품 ${products}개, 옵션(재고) ${variants}개, 선수 ${players}명, 쿠폰 ${coupons.length}개`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
