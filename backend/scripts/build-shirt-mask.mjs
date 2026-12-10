// 상품 사진 합성용 마스크 만들기 (사진을 바꿀 때만 다시 실행)
// 입력: assets/shirt-base.jpg (흰 티셔츠 사진)
// 출력: assets/shirt-mask.png (티셔츠=흰색, 배경=검정), assets/shirt-mask-debug.jpg (확인용)
//
// 방법
// 1) 밝기가 급하게 바뀌는 곳(옷 테두리)을 벽으로 보고, 이미지 가장자리에서 벽을 넘지 않게 배경을 채운다.
// 2) 배경과 맞닿은 곳에서 어두운 픽셀(벽에 진 그림자)을 일정 깊이까지 걷어낸다.
// 3) 벽 기준을 다르게 한 두 결과가 모두 "옷"이라고 한 곳만 남긴다 (각자 새는 곳이 달라서 서로 보완된다).
// 4) 옷걸이 철사를 지우고, 가장 큰 덩어리만 남기고, 안쪽 구멍을 메운다.
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const SRC = fileURLToPath(new URL("../assets/shirt-base.jpg", import.meta.url));
const OUT = SRC.replace("shirt-base.jpg", "shirt-mask.png");
const DEBUG = SRC.replace("shirt-base.jpg", "shirt-mask-debug.jpg");

/** 이 높이(px)보다 위에는 옷걸이만 있다 */
const TOP_CUT = 372;

const { data, info } = await sharp(SRC).greyscale().blur(1.5).raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, N = W * H;
const queue = new Int32Array(N);

function neighbors(i) {
  const x = i % W, y = (i / W) | 0;
  return [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1];
}

/** 가장자리에서 시작해 cond 를 만족하는 픽셀로 퍼져 나간다 */
function floodFromBorder(cond) {
  const seen = new Uint8Array(N);
  let head = 0, tail = 0;
  const push = (i) => { if (!seen[i] && cond(i)) { seen[i] = 1; queue[tail++] = i; } };
  for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
  while (head < tail) for (const j of neighbors(queue[head++])) if (j >= 0) push(j);
  return seen;
}

function buildMask({ edge, wallR, peel, peelDepth }) {
  // 경계 세기(Sobel)로 벽 만들기
  let wall = new Uint8Array(N);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const p = (xx, yy) => data[yy * W + xx];
    const gx = -p(x-1,y-1) - 2*p(x-1,y) - p(x-1,y+1) + p(x+1,y-1) + 2*p(x+1,y) + p(x+1,y+1);
    const gy = -p(x-1,y-1) - 2*p(x,y-1) - p(x+1,y-1) + p(x-1,y+1) + 2*p(x,y+1) + p(x+1,y+1);
    wall[y * W + x] = Math.hypot(gx, gy) > edge ? 1 : 0;
  }
  // 벽을 두껍게 해서 작은 틈을 막는다
  const thick = new Uint8Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!wall[y * W + x]) continue;
    for (let dy = -wallR; dy <= wallR; dy++) for (let dx = -wallR; dx <= wallR; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < W && yy < H) thick[yy * W + xx] = 1;
    }
  }
  wall = thick;

  const bg = floodFromBorder((i) => !wall[i]);
  const mask = new Uint8Array(N);
  for (let i = TOP_CUT * W; i < N; i++) mask[i] = bg[i] ? 0 : 1;

  // 그림자 걷어내기
  if (peel) {
    const dist = new Uint16Array(N);
    let head = 0, tail = 0;
    for (let i = 0; i < N; i++) if (!mask[i]) queue[tail++] = i;
    while (head < tail) {
      const i = queue[head++];
      if (dist[i] >= peelDepth) continue;
      for (const j of neighbors(i)) {
        if (j >= 0 && mask[j] && data[j] < peel) { mask[j] = 0; dist[j] = dist[i] + 1; queue[tail++] = j; }
      }
    }
  }
  return mask;
}

/** 침식(erode) 또는 팽창(dilate). 가로·세로로 나눠 계산 */
function morph(src, r, erode) {
  const pass = (input, horizontal) => {
    const out = new Uint8Array(N);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let v = erode ? 1 : 0;
      for (let k = -r; k <= r; k++) {
        const xx = horizontal ? x + k : x, yy = horizontal ? y : y + k;
        const s = xx < 0 || yy < 0 || xx >= W || yy >= H ? 0 : input[yy * W + xx];
        v = erode ? v & s : v | s;
        if (v !== (erode ? 1 : 0)) break;
      }
      out[y * W + x] = v;
    }
    return out;
  };
  return pass(pass(src, true), false);
}

const strict = buildMask({ edge: 14, wallR: 2, peel: 218, peelDepth: 30 });
const loose = buildMask({ edge: 10, wallR: 3, peel: 218, peelDepth: 30 });
let mask = new Uint8Array(N);
for (let i = 0; i < N; i++) mask[i] = strict[i] & loose[i];

// 옷걸이 철사처럼 얇은 것 지우기 (열림 연산)
mask = morph(morph(mask, 7, true), 7, false);

// 가장 큰 덩어리만 남기기
const label = new Int32Array(N);
let best = 0, bestSize = 0, id = 0;
for (let s = 0; s < N; s++) {
  if (!mask[s] || label[s]) continue;
  id++;
  let size = 0, head = 0, tail = 0;
  queue[tail++] = s; label[s] = id;
  while (head < tail) {
    const i = queue[head++]; size++;
    for (const j of neighbors(i)) if (j >= 0 && mask[j] && !label[j]) { label[j] = id; queue[tail++] = j; }
  }
  if (size > bestSize) { bestSize = size; best = id; }
}
for (let i = 0; i < N; i++) mask[i] = label[i] === best ? 1 : 0;

// 안쪽 구멍 메우기
const outside = floodFromBorder((i) => !mask[i]);
for (let i = 0; i < N; i++) if (!outside[i]) mask[i] = 1;

// 소매 아래 몸통 옆선 바로잡기: 줄마다 왼쪽·오른쪽 끝을 구해 위아래 중앙값으로 맞춘다
// (오른쪽 허리 부근 배경이 밝아서 옷으로 잘못 잡힌 돌기를 없앤다)
{
  const Y0 = 1080, Y1 = 1750, WIN = 160;
  const L = new Int32Array(H).fill(-1), R = new Int32Array(H).fill(-1);
  for (let y = Y0 - WIN; y <= Y1 + WIN; y++) {
    for (let x = 0; x < W; x++) if (mask[y * W + x]) { if (L[y] < 0) L[y] = x; R[y] = x; }
  }
  const median = (arr, y) => {
    const v = [];
    for (let k = y - WIN; k <= y + WIN; k++) if (arr[k] >= 0) v.push(arr[k]);
    v.sort((a, b) => a - b);
    return v[v.length >> 1];
  };
  for (let y = Y0; y <= Y1; y++) {
    const l = median(L, y), r = median(R, y);
    for (let x = 0; x < W; x++) mask[y * W + x] = x >= l && x <= r ? 1 : 0;
  }
}

// 경계 픽셀까지 덮도록 2px 넓힌다 (덜 덮으면 원래 흰 옷이 테두리로 비친다)
mask = morph(mask, 2, false);

// 윤곽선 다듬기: 크게 흐린 뒤 절반 기준으로 자르면 작은 돌기와 홈이 사라진다
{
  const raw = Buffer.alloc(N);
  for (let i = 0; i < N; i++) raw[i] = mask[i] ? 255 : 0;
  const smooth = await sharp(raw, { raw: { width: W, height: H, channels: 1 } }).blur(9).extractChannel(0).raw().toBuffer();
  for (let i = 0; i < N; i++) mask[i] = smooth[i] >= 128 ? 1 : 0;
}

// 저장 (경계를 살짝 부드럽게)
const out = Buffer.alloc(N);
let minX = W, minY = H, maxX = 0, maxY = 0, area = 0;
for (let i = 0; i < N; i++) {
  if (!mask[i]) continue;
  out[i] = 255; area++;
  const x = i % W, y = (i / W) | 0;
  if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
}
await sharp(out, { raw: { width: W, height: H, channels: 1 } }).blur(1.2).png().toFile(OUT);
console.log(`마스크 저장: ${OUT}`);
console.log(`옷 영역 bbox: x ${minX}~${maxX}, y ${minY}~${maxY} (이미지 ${W}x${H}), 면적 ${((area / N) * 100).toFixed(1)}%`);

// 확인용: 옷 영역을 빨갛게 칠한 이미지
const rgb = await sharp(SRC).raw().toBuffer();
const dbg = Buffer.from(rgb);
for (let i = 0; i < N; i++) {
  if (!mask[i]) continue;
  dbg[i * 3] = Math.min(255, dbg[i * 3] * 0.5 + 128);
  dbg[i * 3 + 1] *= 0.5;
  dbg[i * 3 + 2] *= 0.5;
}
await sharp(dbg, { raw: { width: W, height: H, channels: 3 } }).resize(700).jpeg().toFile(DEBUG);
