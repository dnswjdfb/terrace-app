// 상품 사진 만들기: 흰 티셔츠 사진(assets/shirt-base.jpg)에 유니폼 색과 무늬를 입혀 상품마다 한 장씩 저장한다.
// 실행: npx tsx scripts/generate-product-images.ts [클럽 slug ...]
// 출력: ../frontend/public/products/{상품 slug}.jpg (800x1000)
//
// 원본 사진: "Ringflash Tshirt Blank Template" by THOR, CC BY 2.0 → 사이트에 출처를 표시한다 (prisma/data/credits.ts)
// 옷 영역은 scripts/build-shirt-mask.mjs 가 만든 assets/shirt-mask.png 를 쓴다.
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { CLUBS, type Kit } from "../prisma/data/catalog";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const BASE = here("../assets/shirt-base.jpg");
const MASK = here("../assets/shirt-mask.png");
const OUT_DIR = here("../../frontend/public/products/");

// 원본 사진 안의 옷 위치 (px). 마스크 bbox 와 사진을 보고 정한 값
const TORSO_LEFT = 345; // 몸통 왼쪽 끝 (이보다 바깥은 소매)
const TORSO_RIGHT = 1052;
const SLEEVE_BOTTOM = 1050; // 소매가 끝나는 높이
const CENTER_X = (TORSO_LEFT + TORSO_RIGHT) / 2;
const COLLAR = { left: 520, right: 905, depth: 30 }; // 목 부분 테두리
const CUFF_DEPTH = 34; // 소매 끝 테두리

const toLinear = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const toSrgb = (c: number) => {
  const v = c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
  return Math.max(0, Math.min(255, Math.round(v * 255)));
};
const hex = (h: string) => [1, 3, 5].map((i) => toLinear(parseInt(h.slice(i, i + 2), 16)));

const base = await sharp(BASE).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = base.info.width, H = base.info.height, N = W * H;
const mask = await sharp(MASK).extractChannel(0).raw().toBuffer();

// 밝기(그림자) 지도: 옷의 가장 밝은 부분을 1로 둔다
const shade = new Float32Array(N);
const lums: number[] = [];
for (let i = 0; i < N; i++) {
  const l = 0.2126 * toLinear(base.data[i * 3]) + 0.7152 * toLinear(base.data[i * 3 + 1]) + 0.0722 * toLinear(base.data[i * 3 + 2]);
  shade[i] = l;
  if (mask[i] > 250 && i % 7 === 0) lums.push(l);
}
lums.sort((a, b) => a - b);
const white = lums[Math.floor(lums.length * 0.97)];
for (let i = 0; i < N; i++) shade[i] = Math.min(1.06, shade[i] / white);

// 열(x)마다 옷의 맨 위, 소매 영역의 맨 아래
const topY = new Int32Array(W).fill(-1);
const sleeveEnd = new Int32Array(W).fill(-1);
for (let x = 0; x < W; x++) {
  for (let y = 0; y < H; y++) if (mask[y * W + x] > 127) { topY[x] = y; break; }
  if (x < TORSO_LEFT || x > TORSO_RIGHT) {
    for (let y = SLEEVE_BOTTOM + 40; y >= 0; y--) if (mask[y * W + x] > 127) { sleeveEnd[x] = y; break; }
  }
}

type Region = 0 | 1 | 2; // 바탕, 보조, 트림

function regionAt(kit: Kit, x: number, y: number): Region {
  const [pattern] = kit;
  const sleeve = (x < TORSO_LEFT || x > TORSO_RIGHT) && y < SLEEVE_BOTTOM + 40;
  if (x >= COLLAR.left && x <= COLLAR.right && topY[x] >= 0 && y - topY[x] < COLLAR.depth) return 2;
  if (sleeve && sleeveEnd[x] >= 0 && sleeveEnd[x] - y < CUFF_DEPTH) return 2;
  switch (pattern) {
    case "STRIPES": {
      const w = (TORSO_RIGHT - TORSO_LEFT) / 7; // 몸통에 세로줄 7개
      return Math.floor((x - TORSO_LEFT) / w + 0.5) % 2 === 0 ? 0 : 1;
    }
    case "HOOPS":
      return Math.floor((y - 380) / 150) % 2 === 0 ? 0 : 1;
    case "HALVES":
      return x < CENTER_X ? 0 : 1;
    case "SASH": {
      // 오른쪽 어깨에서 왼쪽 허리로 내려가는 띠 (사진 기준 왼쪽 위 → 오른쪽 아래)
      const [ax, ay, bx, by] = [380, 520, 1040, 1720];
      const d = Math.abs((by - ay) * x - (bx - ax) * y + bx * ay - by * ax) / Math.hypot(by - ay, bx - ax);
      return d < 85 ? 1 : 0;
    }
    case "SLEEVES":
      return sleeve ? 1 : 0;
    default:
      return 0;
  }
}

async function render(kit: Kit, file: string) {
  const colors = [hex(kit[1]), hex(kit[2]), hex(kit[3])];
  const out = Buffer.from(base.data);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const a = mask[i] / 255;
      if (a === 0) continue;
      const c = colors[regionAt(kit, x, y)];
      const s = shade[i];
      // 색이 어두울수록 주름이 잘 안 보이므로 하이라이트를 살짝 더한다
      for (let k = 0; k < 3; k++) {
        const lit = c[k] * s + Math.max(0, s - 0.85) * 0.12 * (1 - c[k]);
        const v = toSrgb(lit);
        out[i * 3 + k] = Math.round(v * a + base.data[i * 3 + k] * (1 - a));
      }
    }
  }
  // 4:5 비율로 자르기: 옷걸이부터 밑단까지 들어가게 세로를 정하고, 모자라는 가로는 배경을 이어 붙인다
  const top = 60, height = 1960, width = Math.round((height * 4) / 5);
  const pad = Math.round((width - W) / 2);
  const tall = await sharp(out, { raw: { width: W, height: H, channels: 3 } })
    .extract({ left: 0, top, width: W, height })
    .raw()
    .toBuffer();
  // sharp 는 한 파이프라인 안에서 resize 를 extend 보다 먼저 하므로 단계를 나눈다.
  // 가장자리는 배경 픽셀을 그대로 늘린다 (mirror 는 소매가 비쳐 보인다)
  const wide = await sharp(tall, { raw: { width: W, height, channels: 3 } })
    .extend({ left: pad, right: width - W - pad, extendWith: "copy" })
    .raw()
    .toBuffer();
  await sharp(wide, { raw: { width, height, channels: 3 } })
    .resize(800, 1000)
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(file);
}

mkdirSync(OUT_DIR, { recursive: true });
const only = process.argv.slice(2);
const targets = only.length ? CLUBS.filter((c) => only.includes(c.slug)) : CLUBS;
let n = 0;
for (const club of targets) {
  for (const [type, kit] of [["home", club.home], ["away", club.away], ["third", club.third]] as const) {
    await render(kit, `${OUT_DIR}${club.slug}-${type}-2627.jpg`);
    n++;
  }
  process.stdout.write(`${club.slug} `);
}
console.log(`\n상품 사진 ${n}장 저장: ${OUT_DIR}`);
