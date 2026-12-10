import { cacheLife } from "next/cache";
import { serverApi } from "./api/server";
import type { Club, League } from "./api/types";
import { readableOn } from "./club-theme";

async function fetchLeagues() {
  "use cache";
  cacheLife("hours"); // 리그·클럽 목록은 거의 바뀌지 않는다
  return (await serverApi<{ items: League[] }>("/leagues")).items;
}

/** 리그 목록(리그별 클럽 포함). 백엔드가 꺼져 있으면 빈 목록 (실패는 캐시하지 않는다) */
export async function getLeagues(): Promise<League[]> {
  try {
    return await fetchLeagues();
  } catch {
    return [];
  }
}

/** 모든 클럽 */
export async function getClubs(): Promise<Club[]> {
  return (await getLeagues()).flatMap((l) => l.clubs);
}

/** 클럽별 테마 CSS. <html data-club="..."> 에 따라 CSS 변수가 바뀐다 */
export function clubThemeCss(clubs: Club[]) {
  return clubs
    .filter((c) => /^[a-z-]+$/.test(c.slug) && /^#[0-9A-Fa-f]{6}$/.test(c.brand) && /^#[0-9A-Fa-f]{6}$/.test(c.accent))
    .map((c) => `[data-club="${c.slug}"]{--club:${c.brand};--club-fg:${readableOn(c.brand)};--club-accent:${c.accent}}`)
    .join("");
}
