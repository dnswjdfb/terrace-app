// 확인용: 여러 사진을 한 장에 모아 본다.  npx tsx scripts/contact-sheet.ts out.jpg cols thumbW file...
import sharp from "sharp";
const [out, colsS, wS, ...files] = process.argv.slice(2);
const cols = Number(colsS), w = Number(wS);
const tiles = await Promise.all(files.map((f) => sharp(f).resize(w, Math.round(w * 1.25), { fit: "cover" }).toBuffer()));
const h = Math.round(w * 1.25), rows = Math.ceil(files.length / cols);
await sharp({ create: { width: cols * w, height: rows * h, channels: 3, background: "#fff" } })
  .composite(tiles.map((input, i) => ({ input, left: (i % cols) * w, top: Math.floor(i / cols) * h })))
  .jpeg().toFile(out);
