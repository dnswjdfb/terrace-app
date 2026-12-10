// 클럽별 1군 선수 명단 받기 (영어 위키백과 공식 API: 클럽 문서의 "Fs player" 표)
// 실행: npx tsx scripts/fetch-squads.ts [slug ...]
// 출력: prisma/data/squads.json → npm run db:seed 가 DB(players)에 넣는다
//
// 문서의 첫 번째 선수단 표(Fs start ~ Fs end)만 읽는다. 그 뒤에 오는 임대 선수 표는 건너뛴다.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CLUB_ARTICLES } from "../prisma/data/articles";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const OUT = here("../prisma/data/squads.json");
const API = "https://en.wikipedia.org/w/api.php";
const HEADERS = { "User-Agent": "TerracePortfolio/0.1 (local dev script)" };

export type SquadPlayer = { number: number; name: string; printName: string; position: "GK" | "DF" | "MF" | "FW"; captain: boolean };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function wikitext(title: string) {
  const url = `${API}?action=parse&page=${encodeURIComponent(title)}&prop=wikitext&format=json&formatversion=2&redirects=1`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, { headers: HEADERS });
    if (res.status === 429) {
      await sleep(5000 * (attempt + 1));
      continue;
    }
    const json = (await res.json()) as { parse?: { wikitext: string } };
    return json.parse?.wikitext ?? "";
  }
  return "";
}

/** "[[Ben White (footballer)|Ben White]]" → "Ben White" */
function displayName(raw: string) {
  return raw
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/\{\{[^}]*\}\}/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** 실제 유니폼에 성이 아닌 이름·별명으로 찍히는 선수 */
const PRINT_OVERRIDES: Record<string, string> = {
  "Vinícius Júnior": "VINI JR.", "Lamine Yamal": "LAMINE YAMAL", "Gabriel Magalhães": "GABRIEL",
  "Trent Alexander-Arnold": "TRENT", "Bruno Guimarães": "BRUNO G.", "Gabriel Martinelli": "MARTINELLI",
  "Bruno Fernandes": "B.FERNANDES", "Gabriel Jesus": "G.JESUS", "Rodrygo": "RODRYGO", "Ferran Torres": "FERRAN",
  "Fermín López": "FERMIN", "Dani Olmo": "OLMO", "Marc Casadó": "CASADO", "Nico Williams": "NICO WILLIAMS",
  "Iñaki Williams": "I.WILLIAMS", "Joan García": "JOAN GARCIA", "Eric García": "ERIC",
  "Lautaro Martínez": "LAUTARO", "Lisandro Martínez": "LICHA", "Rodrigo De Paul": "DE PAUL",
};

/** 등판에 찍는 이름: 성(마지막 단어), 영문 대문자, 12자까지. 한 단어 이름(Pedri)은 그대로 */
function printNameOf(name: string) {
  if (PRINT_OVERRIDES[name]) return PRINT_OVERRIDES[name];
  const plain = name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ø/gi, "O").replace(/æ/gi, "AE").replace(/ß/g, "SS");
  const words = plain.split(" ").filter(Boolean);
  // "Van Dijk", "De Bruyne" 처럼 성 앞의 소문자·접두어는 붙여 쓴다
  const PREFIX = /^(van|von|de|da|di|del|der|dos|das|le|la|ter|ten|el|al|mac|mc)$/i;
  let last = words.at(-1) ?? "";
  for (let i = words.length - 2; i >= 1 && PREFIX.test(words[i]); i--) last = `${words[i]} ${last}`;
  let out = last.toUpperCase().replace(/[^A-Z .'-]/g, "");
  // 12자를 넘는 겹성(Milinković-Savić)은 앞부분만
  if (out.length > 12 && out.includes("-")) out = out.split("-")[0];
  return out.slice(0, 12).trim();
}

function parseSquad(text: string): SquadPlayer[] {
  const start = text.search(/\{\{\s*Fs start/i);
  if (start < 0) return [];
  const end = text.slice(start).search(/\{\{\s*Fs end/i);
  const block = text.slice(start, end < 0 ? undefined : start + end);
  const players: SquadPlayer[] = [];
  for (const m of block.matchAll(/\{\{\s*Fs player\s*\|((?:[^{}]|\{\{[^{}]*\}\})*)\}\}/gi)) {
    const fields: Record<string, string> = {};
    for (const part of m[1].split(/\|(?![^[]*\]\])/)) {
      const eq = part.indexOf("=");
      if (eq > 0) fields[part.slice(0, eq).trim().toLowerCase()] = part.slice(eq + 1).trim();
    }
    const number = Number(fields.no);
    const name = displayName(fields.name ?? "");
    const pos = (fields.pos ?? "").toUpperCase();
    if (!Number.isInteger(number) || number < 1 || number > 99 || !name || !["GK", "DF", "MF", "FW"].includes(pos)) continue;
    const printName = printNameOf(name);
    if (!printName) continue;
    players.push({ number, name, printName, position: pos as SquadPlayer["position"], captain: /\|\s*captain\]\]|\bcaptain\b/i.test(fields.other ?? "") && !/vice/i.test(fields.other ?? "") });
  }
  return players.sort((a, b) => a.number - b.number);
}

const only = process.argv.slice(2);
const squads: Record<string, SquadPlayer[]> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
// --reprint: 다시 받지 않고 저장된 명단의 마킹 이름만 다시 계산
if (only[0] === "--reprint") {
  for (const list of Object.values(squads)) for (const pl of list) pl.printName = printNameOf(pl.name);
  writeFileSync(OUT, JSON.stringify(squads, null, 1) + "\n");
  console.log("마킹 이름 다시 계산 완료");
  process.exit(0);
}
for (const [slug, title] of Object.entries(CLUB_ARTICLES)) {
  if (only.length && !only.includes(slug)) continue;
  const players = parseSquad(await wikitext(title));
  if (players.length) squads[slug] = players;
  console.log(`  ${players.length ? "✓" : "✗"} ${slug}: ${players.length}명`);
  await sleep(800);
}
writeFileSync(OUT, JSON.stringify(squads, null, 1) + "\n");
console.log(`완료: ${Object.keys(squads).length}개 클럽 → ${OUT}`);
