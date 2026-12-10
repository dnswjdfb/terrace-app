// 리그·클럽 배너 사진 받기 (Wikimedia Commons 공식 API, 자유 라이선스 사진만)
// 실행: npx tsx scripts/fetch-club-photos.ts [slug ...]     (slug 를 주면 그것만 다시 받는다)
// 출력: ../frontend/public/clubs/{slug}.jpg, ../frontend/public/leagues/{slug}.jpg
//       prisma/data/photos.json (작가·라이선스·원본 주소) → npm run db:seed 가 DB에 넣는다
//
// 클럽 공식 마스코트·엠블럼은 상표라 쓰지 않는다. 대신 팀 별명이 된 실제 동물·상징물, 없으면 연고 도시 사진을 쓴다.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { CLUBS, LEAGUES } from "../prisma/data/catalog";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const PUBLIC = here("../../frontend/public/");
const MANIFEST = here("../prisma/data/photos.json");
const API = "https://commons.wikimedia.org/w/api.php";
const HEADERS = { "User-Agent": "TerracePortfolio/0.1 (local dev script)" };

/** 검색 결과에서 n번째 후보를 쓰거나(skip), 특정 파일을 직접 지정한다(file) */
const OVERRIDES: Record<string, { skip?: number; file?: string; query?: string }> = {};

const ALLOWED = [/^CC0/i, /^Public domain/i, /^CC BY(-SA)? [\d.]+/i, /^PD/i];

type Photo = { url: string; alt: string; credit: string; license: string; source: string; file: string };

/** 429(요청 너무 많음)이면 잠깐 쉬었다가 다시 시도 */
async function get(url: string) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: HEADERS });
    if (res.status !== 429 || attempt >= 5) return res;
    const wait = Number(res.headers.get("retry-after")) || 5 * 2 ** attempt;
    await new Promise((r) => setTimeout(r, wait * 1000));
  }
}

const stripHtml = (s = "") => s.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();

async function search(query: string) {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    generator: "search",
    gsrnamespace: "6",
    gsrsearch: `${query} filetype:bitmap`,
    gsrlimit: "30",
    prop: "imageinfo",
    iiprop: "url|size|mime|extmetadata",
    iiurlwidth: "2000",
  });
  const res = await get(`${API}?${params}`);
  if (!res.ok) throw new Error(`Commons API ${res.status}`);
  const json = await res.json();
  const pages: any[] = json.query?.pages ?? [];
  return pages.sort((a, b) => a.index - b.index);
}

async function byFile(title: string) {
  const params = new URLSearchParams({
    action: "query", format: "json", formatversion: "2", titles: title,
    prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "2000",
  });
  const res = await get(`${API}?${params}`);
  const json = await res.json();
  return json.query?.pages ?? [];
}

/** 구장 문서(영어 위키백과)의 대표 사진 파일 이름. 자유 라이선스 사진만 (pilicense=free) */
async function stadiumFile(title: string): Promise<string | null> {
  const params = new URLSearchParams({
    action: "query", format: "json", formatversion: "2", redirects: "1", titles: title,
    prop: "pageimages", piprop: "name", pilicense: "free",
  });
  const json = await (await get(`https://en.wikipedia.org/w/api.php?${params}`)).json();
  const name = json.query?.pages?.[0]?.pageimage;
  return name ? `File:${name}` : null;
}

/** 선명도: 라플라시안(윤곽 강조) 결과의 분산. 흐린 사진일수록 작다 */
const MIN_SHARPNESS = 150;
async function sharpness(jpeg: Buffer) {
  const data = await sharp(jpeg).greyscale().resize(1000).convolve({ width: 3, height: 3, kernel: [0, 1, 0, 1, -4, 1, 0, 1, 0] }).raw().toBuffer();
  let mean = 0, v = 0;
  for (const x of data) mean += x;
  mean /= data.length;
  for (const x of data) v += (x - mean) ** 2;
  return v / data.length;
}

function usable(page: any, minWidth = 1600) {
  const info = page.imageinfo?.[0];
  if (!info || info.mime !== "image/jpeg") return false;
  if (info.width < minWidth || info.width / info.height < 1.25) return false; // 가로로 넓은 사진만
  const license = info.extmetadata?.LicenseShortName?.value ?? "";
  return ALLOWED.some((re) => re.test(license));
}

async function fetchOne(key: string, dir: string, slug: string, query: string, alt: string, stadium?: string): Promise<Photo | null> {
  const o = OVERRIDES[slug] ?? {};
  let pages: any[] = [];
  if (o.file) pages = await byFile(o.file);
  // 구장이 있으면 구장 문서의 대표 사진을 먼저 쓰고, 마땅치 않으면 Commons 검색 (구장 이름)
  if (!pages.length && stadium) {
    const file = await stadiumFile(stadium);
    if (file) pages = (await byFile(file)).filter((p: any) => usable(p, 1200));
  }
  // 구장 문서 사진 다음에 Commons 검색 결과를 후보로 이어 붙인다
  pages = [...pages, ...(await search(o.query ?? query)).filter((p) => usable(p))].slice(o.skip ?? 0);
  const file = `${PUBLIC}${dir}/${slug}.jpg`;
  let page: any = null;
  // 흐릿한 사진(초점 나감, 작은 사진 확대)은 건너뛰고 다음 후보를 쓴다
  for (const candidate of pages.slice(0, 6)) {
    const img = await get(candidate.imageinfo[0].thumburl ?? candidate.imageinfo[0].url);
    if (!img.ok) continue;
    const out = await sharp(Buffer.from(await img.arrayBuffer()))
      .resize(2000, 1125, { fit: "cover", position: sharp.strategy.attention })
      .jpeg({ quality: 80, mozjpeg: true })
      .toBuffer();
    const score = await sharpness(out);
    if (score < MIN_SHARPNESS) {
      console.warn(`  … ${key}: ${candidate.title} 흐릿함 (${score.toFixed(0)}), 다음 후보`);
      continue;
    }
    await sharp(out).toFile(file);
    page = candidate;
    break;
  }
  if (!page) {
    console.warn(`  ✗ ${key}: 쓸 수 있는 사진 없음 (${query})`);
    return null;
  }
  const info = page.imageinfo[0];
  const meta = info.extmetadata ?? {};
  const artist = stripHtml(meta.Artist?.value) || "Unknown author";
  const license = meta.LicenseShortName?.value ?? "";
  console.log(`  ✓ ${key}: ${page.title} — ${artist} (${license})`);
  return {
    url: `/${dir}/${slug}.jpg`,
    alt,
    credit: `${artist}, ${page.title.replace(/^File:/, "")}`.slice(0, 300),
    license,
    source: info.descriptionurl,
    file: page.title,
  };
}

const manifest: Record<string, Photo> = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, "utf8")) : {};
const only = process.argv.slice(2);
mkdirSync(`${PUBLIC}clubs`, { recursive: true });
mkdirSync(`${PUBLIC}leagues`, { recursive: true });

const jobs = [
  ...LEAGUES.map((l) => ({ key: `league:${l.slug}`, dir: "leagues", slug: l.slug, query: l.photoQuery, alt: `${l.nameKo} 배너 사진` })),
  ...CLUBS.map((c) => ({ key: `club:${c.slug}`, dir: "clubs", slug: c.slug, query: c.photoQuery, alt: `${c.nameKo} 배너 사진: ${c.symbol}`, stadium: c.stadium })),
].filter((j) => (only.length ? only.includes(j.slug) : !manifest[j.key]));

for (const job of jobs) {
  try {
    const photo = await fetchOne(job.key, job.dir, job.slug, job.query, job.alt, "stadium" in job ? job.stadium : undefined);
    if (photo) manifest[job.key] = photo;
  } catch (e) {
    console.warn(`  ✗ ${job.key}: ${(e as Error).message}`);
  }
  writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
  await new Promise((r) => setTimeout(r, 2000)); // API 예의상 천천히
}
console.log(`완료: ${Object.keys(manifest).length}개 사진 → ${MANIFEST}`);
