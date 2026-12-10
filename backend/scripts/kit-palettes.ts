/**
 * 실제 유니폼 사진(frontend/public/kits/*.jpg)에서 유니폼 색 두 가지를 뽑아
 * frontend/src/lib/kit-palettes.json 에 저장한다. 첫 화면 슬라이드 바탕색에 쓴다.
 *
 *   npx tsx scripts/kit-palettes.ts
 *
 * 방법: 사진을 작게 줄인 뒤 유니폼이 있는 가운데 영역만 본다. 바탕(네 귀퉁이 색)과
 * 피부색으로 보이는 점은 빼고, 색을 칸으로 묶어 가장 많은 색(main)과
 * 그와 충분히 다른 두 번째 색(second)을 고른다.
 */
import { readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const KITS = path.resolve(import.meta.dirname, "../../frontend/public/kits");
const OUT = path.resolve(import.meta.dirname, "../../frontend/src/lib/kit-palettes.json");
const W = 60;
const H = 75;

type RGB = [number, number, number];
const dist = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const hex = (c: RGB) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const isSkin = ([r, g, b]: RGB) =>
  r > 95 && g > 40 && b > 20 && r > g && r > b && r - g > 15 && Math.max(r, g, b) - Math.min(r, g, b) > 15 && g > b - 10 && r - b < 150 && g / r > 0.55;

async function palette(file: string) {
  const { data } = await sharp(file).resize(W, H, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = (x: number, y: number): RGB => {
    const i = (y * W + x) * 3;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const corners = [px(1, 1), px(W - 2, 1), px(1, H - 2), px(W - 2, H - 2)];
  const bg = corners.reduce<RGB>((s, c) => [s[0] + c[0] / 4, s[1] + c[1] / 4, s[2] + c[2] / 4], [0, 0, 0]);

  const buckets = new Map<string, { n: number; sum: RGB }>();
  for (let y = Math.floor(H * 0.32); y < Math.floor(H * 0.82); y++) {
    for (let x = Math.floor(W * 0.22); x < Math.floor(W * 0.78); x++) {
      const c = px(x, y);
      if (dist(c, bg) < 28 || isSkin(c)) continue;
      const key = c.map((v) => v >> 5).join(",");
      const b = buckets.get(key) ?? { n: 0, sum: [0, 0, 0] };
      b.n++;
      b.sum = [b.sum[0] + c[0], b.sum[1] + c[1], b.sum[2] + c[2]];
      buckets.set(key, b);
    }
  }
  const ranked = [...buckets.values()]
    .sort((a, b) => b.n - a.n)
    .map((b) => ({ n: b.n, c: b.sum.map((v) => v / b.n) as RGB }));
  if (ranked.length === 0) return null;
  const main = ranked[0];
  const second = ranked.find((r) => dist(r.c, main.c) > 90 && r.n > main.n * 0.06) ?? null;
  return { main: hex(main.c), second: second ? hex(second.c) : null };
}

const out: Record<string, { main: string; second: string | null }> = {};
for (const f of readdirSync(KITS).filter((f) => f.endsWith(".jpg")).sort()) {
  const p = await palette(path.join(KITS, f));
  if (p) out[f.replace(/\.jpg$/, "")] = p;
}
writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n");
console.log(`유니폼 색 ${Object.keys(out).length}개 → ${path.relative(process.cwd(), OUT)}`);
