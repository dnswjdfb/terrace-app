/**
 * 레트로 유니폼(1990~2010) 사진을 받아 가공하고 prisma/data/retro.json 매니페스트를 만든다.
 *
 *   npx tsx scripts/import-retro.ts
 *
 * 입력: assets/kits/retro-copa.json (COPA Football 공개 상품 목록에서 우리 클럽만 고른 것)
 *       assets/kits/retro-extra.json (그 밖의 쇼핑몰에서 옷만 찍은 사진이 있는 것: { club, kit, season, title, img, source }) — 둘 다 git에 올리지 않음
 * 사진 기준: 모델 없이 "옷만" 찍은 사진, 바탕은 흰색. 한 상품에 사진 한 장.
 *   - 원본 바탕(아주 옅은 회색)을 흰색으로 바꾸고, 여백을 잘라 800x1000 흰 바탕 가운데에 놓는다.
 * 같은 클럽·시즌·종류가 겹치면 처음 것만 쓴다 (DB 유일 조건).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

type Source = { club: string; kit: "home" | "away" | "third"; title: string; year?: number; y2?: string | null; handle?: string; img: string; season?: string; source?: string };

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT_DIR = path.resolve(ROOT, "../frontend/public/kits/retro");
const EXTRA = path.join(ROOT, "assets/kits/retro-extra.json");
// 지난 시즌(25/26): assets/kits/tools/pd-lastseason.mjs 가 만든 목록 (Pro:Direct, 옷만 찍은 목록용 사진)
const LAST = path.join(ROOT, "assets/kits/lastseason.json");
const sources = [
  ...(existsSync(LAST) ? (JSON.parse(readFileSync(LAST, "utf8")) as Source[]) : []),
  ...(JSON.parse(readFileSync(path.join(ROOT, "assets/kits/retro-copa.json"), "utf8")) as Source[]),
  ...(existsSync(EXTRA) ? (JSON.parse(readFileSync(EXTRA, "utf8")) as Source[]) : []),
];

/** 1991, "92" → "91/92".  한 해만 있으면 "1993" */
const seasonOf = (s: Source) => s.season ?? (s.y2 ? `${String(s.year).slice(2)}/${s.y2}` : String(s.year));

async function whiten(buf: Buffer) {
  const img = sharp(buf).flatten({ background: "#ffffff" }).removeAlpha();
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  // 밝고 색이 거의 없는 점(바탕)은 완전한 흰색으로
  for (let i = 0; i < data.length; i += 3) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if (r > 226 && g > 226 && b > 226 && Math.max(r, g, b) - Math.min(r, g, b) < 14) data[i] = data[i + 1] = data[i + 2] = 255;
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } })
    .trim({ background: "#ffffff", threshold: 10 })
    .resize(700, 880, { fit: "inside" })
    .extend({ top: 60, bottom: 60, left: 60, right: 60, background: "#ffffff" })
    .resize(800, 1000, { fit: "contain", background: "#ffffff" })
    .jpeg({ quality: 86 })
    .toBuffer();
}

async function dominant(file: string) {
  const { data } = await sharp(file).extract({ left: 250, top: 350, width: 300, height: 300 }).resize(1, 1).raw().toBuffer({ resolveWithObject: true });
  return "#" + [...data.subarray(0, 3)].map((v) => v.toString(16).padStart(2, "0")).join("");
}

mkdirSync(OUT_DIR, { recursive: true });
const seen = new Set<string>();
const manifest: { slug: string; club: string; kitType: string; season: string; title: string; url: string; source: string; color: string }[] = [];
for (const s of sources) {
  const season = seasonOf(s);
  const key = `${s.club}|${season}|${s.kit}`;
  if (seen.has(key) || (!s.source && /fourth|final/i.test(s.title))) continue;
  seen.add(key);
  const slug = `${s.club}-${s.kit}-${season.replace("/", "")}`;
  const file = path.join(OUT_DIR, `${slug}.jpg`);
  const src = (s.img.startsWith("//") ? "https:" : "") + s.img;
  if (!existsSync(file)) {
    const res = await fetch(src);
    if (!res.ok) {
      console.warn(`건너뜀 ${slug}: ${res.status}`);
      continue;
    }
    writeFileSync(file, await whiten(Buffer.from(await res.arrayBuffer())));
  }
  manifest.push({
    slug,
    club: s.club,
    kitType: s.kit.toUpperCase(),
    season,
    title: s.title,
    url: `/kits/retro/${slug}.jpg`,
    source: s.source ?? `https://www.copafootball.com/products/${s.handle}`,
    color: await dominant(file),
  });
  console.log(`✓ ${slug}  (${s.title})`);
}
writeFileSync(path.join(ROOT, "prisma/data/retro.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`레트로 유니폼 ${manifest.length}벌`);
