// 클럽 엠블럼 받기 (영어 위키백과 공식 API: 클럽 문서의 대표 이미지)
// 실행: npx tsx scripts/fetch-club-crests.ts [slug ...]
// 출력: ../frontend/public/crests/{slug}.png (256px), prisma/data/crests.json → npm run db:seed 가 DB에 넣는다
//
// ⚠️ 엠블럼은 각 클럽의 상표다. 배포·판매하지 않는 로컬 개인 실행용으로만 쓴다.
//    그래서 이미지 파일(frontend/public/crests/)은 .gitignore 로 git 에 올리지 않는다.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { CLUB_ARTICLES } from "../prisma/data/articles";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const OUT_DIR = here("../../frontend/public/crests/");
const MANIFEST = here("../prisma/data/crests.json");
const API = "https://en.wikipedia.org/w/api.php";
const HEADERS = { "User-Agent": "TerracePortfolio/0.1 (local dev script)" };

const ARTICLES = CLUB_ARTICLES;

async function get(url: string) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: HEADERS });
    if (res.status !== 429 || attempt >= 5) return res;
    await new Promise((r) => setTimeout(r, (Number(res.headers.get("retry-after")) || 5 * 2 ** attempt) * 1000));
  }
}

const manifest: Record<string, string> = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, "utf8")) : {};
const only = process.argv.slice(2);
mkdirSync(OUT_DIR, { recursive: true });

// crests.json 은 git 에 있지만 이미지 파일은 없으므로(상표), 목록이 아니라 실제 파일이 있는지로 판단한다
const slugs = Object.keys(ARTICLES).filter((s) =>
  only.length ? only.includes(s) : !(manifest[s] && existsSync(`${OUT_DIR}${s}.png`)),
);
// 문서 제목은 한 번에 여러 개 물어볼 수 있다 (최대 50개)
for (let i = 0; i < slugs.length; i += 20) {
  const batch = slugs.slice(i, i + 20);
  const params = new URLSearchParams({
    action: "query", format: "json", formatversion: "2", redirects: "1",
    titles: batch.map((s) => ARTICLES[s]).join("|"),
    prop: "pageimages", piprop: "original", pilicense: "any",
  });
  const json = await (await get(`${API}?${params}`)).json();
  // 넘겨주기(redirect)·정규화된 제목을 원래 제목으로 되돌려 찾는다
  const alias = new Map<string, string>();
  for (const n of [...(json.query?.normalized ?? []), ...(json.query?.redirects ?? [])]) alias.set(n.to, n.from);
  const original = (t: string) => { let x = t; while (alias.has(x)) x = alias.get(x)!; return x; };
  for (const page of json.query?.pages ?? []) {
    const slug = batch.find((s) => ARTICLES[s] === original(page.title));
    const src = page.original?.source;
    if (!slug) continue;
    if (!src) { console.warn(`  ✗ ${slug}: 대표 이미지 없음 (${page.title})`); continue; }
    try {
      const img = await get(src);
      if (!img.ok) throw new Error(`download ${img.status}`);
      await sharp(Buffer.from(await img.arrayBuffer()), { density: 300 })
        .resize(256, 256, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toFile(`${OUT_DIR}${slug}.png`);
      manifest[slug] = `/crests/${slug}.png`;
      console.log(`  ✓ ${slug}: ${src.split("/").pop()}`);
    } catch (e) {
      console.warn(`  ✗ ${slug}: ${(e as Error).message}`);
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
}
console.log(`완료: 엠블럼 ${Object.keys(manifest).length}개 → ${OUT_DIR}`);
