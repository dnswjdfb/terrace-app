// 실제 유니폼 상품 사진 넣기
//
// 사진은 각 브랜드·구단의 저작물이라 로컬 개인 실행에서만 쓰고 저장소에는 올리지 않는다.
// 두 가지 방법 중 편한 것을 쓰면 된다.
//
//   1) 파일: backend/assets/kits/ 에 사진을 넣는다. 이름은 {클럽}-{home|away|third}.jpg (png, webp, avif 도 됨)
//        예) arsenal-home.jpg, real-madrid-away.png, inter-third.webp
//   2) 주소: backend/assets/kits/urls.csv 에 한 줄씩 "{클럽}-{종류},{이미지 주소}" 를 적는다
//        예) arsenal-home,https://example.com/arsenal-home.jpg
//
// 실행: npx tsx --env-file=.env scripts/import-kit-photos.ts
// 하는 일: 사진을 800x1000(4:5)으로 맞춰 frontend/public/kits/ 에 저장한 뒤,
//         DB 의 상품 대표 사진을 그 사진으로 바꾼다. 사진이 없는 상품은 기존 합성 사진을 그대로 쓴다.
//         목록은 prisma/data/kits.json 에도 남겨서 npm run db:seed 를 다시 해도 유지된다.
//
// ⚠️ 이 사진들과 kits 폴더는 .gitignore 로 저장소에 올리지 않는다 (로컬 개인 실행용).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { prisma } from "../src/db/prisma";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const IN_DIR = here("../assets/kits/");
const OUT_DIR = here("../../frontend/public/kits/");
const MANIFEST = here("../prisma/data/kits.json");
const SEASON = "2627";
/** 상품 사진 바탕색 (스포츠 쇼핑몰식 연회색) */
const BG = { r: 242, g: 242, b: 242, alpha: 1 };

type Entry = { url: string; source: string };
const manifest: Record<string, Entry> = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, "utf8")) : {};

/** "arsenal-home", "arsenal-home-2627" → "arsenal-home-2627" */
function productSlug(name: string) {
  const m = /^([a-z-]+?)-(home|away|third)(?:-\d{4})?$/.exec(name.toLowerCase().trim());
  return m ? `${m[1]}-${m[2]}-${SEASON}` : null;
}

async function normalize(input: Buffer, slug: string) {
  const meta = await sharp(input).metadata();
  const ratio = (meta.width ?? 1) / (meta.height ?? 1);
  // 쇼핑몰 사진(정사각형·세로형, 모델 착용 사진 포함)은 자르지 않고 가운데 기준 4:5 로 꽉 채운다
  if (ratio <= 1.05) {
    await sharp(input)
      .flatten({ background: "#ffffff" })
      .resize(800, 1000, { fit: "cover", position: "centre" })
      .jpeg({ quality: 88, mozjpeg: true })
      .toFile(`${OUT_DIR}${slug}.jpg`);
    return;
  }
  // 가로로 긴 사진: 둘레의 단색 여백을 잘라 낸 다음 회색 바탕 가운데 정렬
  const trimmed = await sharp(input).flatten({ background: "#ffffff" }).trim({ threshold: 12 }).toBuffer();
  const fitted = await sharp(trimmed).resize(680, 860, { fit: "inside", withoutEnlargement: false }).toBuffer({ resolveWithObject: true });
  const { width, height } = fitted.info;
  await sharp({ create: { width: 800, height: 1000, channels: 4, background: BG } })
    .composite([{ input: fitted.data, left: Math.round((800 - width) / 2), top: Math.round((1000 - height) / 2) }])
    .flatten({ background: BG })
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile(`${OUT_DIR}${slug}.jpg`);
}

const jobs: { slug: string; load: () => Promise<Buffer>; source: string }[] = [];
if (existsSync(IN_DIR)) {
  for (const f of readdirSync(IN_DIR)) {
    const m = /^(.+)\.(jpe?g|png|webp|avif)$/i.exec(f);
    const slug = m && productSlug(m[1]);
    if (slug) jobs.push({ slug, load: async () => readFileSync(IN_DIR + f), source: `file:${f}` });
  }
  const csv = IN_DIR + "urls.csv";
  if (existsSync(csv)) {
    for (const line of readFileSync(csv, "utf8").split(/\r?\n/)) {
      const [name, url] = line.split(",").map((x) => x?.trim());
      const slug = name && productSlug(name);
      if (!slug || !url || !/^https?:\/\//.test(url)) continue;
      jobs.push({
        slug,
        source: url,
        load: async () => {
          const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (local import script)" } });
          if (!res.ok) throw new Error(`다운로드 실패 ${res.status}`);
          return Buffer.from(await res.arrayBuffer());
        },
      });
    }
  }
}

if (!jobs.length) {
  console.log(`넣을 사진이 없어요. ${IN_DIR} 에 {클럽}-{home|away|third}.jpg 파일이나 urls.csv 를 넣어 주세요.`);
  process.exit(0);
}

mkdirSync(OUT_DIR, { recursive: true });
let ok = 0;
for (const job of jobs) {
  const product = await prisma.product.findUnique({ where: { slug: job.slug } });
  if (!product) {
    console.warn(`  ✗ ${job.slug}: 그런 상품이 없어요`);
    continue;
  }
  try {
    await normalize(await job.load(), job.slug);
    const url = `/kits/${job.slug}.jpg`;
    manifest[job.slug] = { url, source: job.source };
    await prisma.$transaction([
      prisma.productImage.deleteMany({ where: { productId: product.id } }),
      prisma.productImage.create({ data: { productId: product.id, url, alt: product.name, credit: null, sortOrder: 0 } }),
    ]);
    ok++;
    console.log(`  ✓ ${job.slug}`);
  } catch (e) {
    console.warn(`  ✗ ${job.slug}: ${(e as Error).message}`);
  }
}
writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
console.log(`완료: ${ok}개 상품 사진을 바꿨어요 (전체 ${Object.keys(manifest).length}개)`);
await prisma.$disconnect();
