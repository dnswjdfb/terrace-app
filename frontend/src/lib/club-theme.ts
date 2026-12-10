// 서버와 브라우저 양쪽에서 쓰는 클럽 테마 함수
//
// 테마는 주소로 정한다: /clubs/{클럽} 과 /products/{클럽}-{종류}-{시즌} 에서는 그 클럽 색, 나머지는 기본(먹색).

/** 주소에서 테마로 쓸 클럽 slug 를 꺼낸다 */
export function clubFromPath(pathname: string): string | null {
  const club = /^\/clubs\/([a-z-]+)\/?$/.exec(pathname);
  if (club) return club[1];
  const product = /^\/products\/([a-z-]+)-(?:home|away|third)-\d+\/?$/.exec(pathname);
  return product ? product[1] : null;
}

/** 첫 화면을 그리기 전에 실행하는 스크립트 (깜빡임 방지). clubFromPath 와 같은 규칙 */
export const THEME_SCRIPT = String.raw`(function(){try{var p=location.pathname,m=/^\/clubs\/([a-z-]+)\/?$/.exec(p)||/^\/products\/([a-z-]+)-(?:home|away|third)-\d+\/?$/.exec(p);if(m)document.documentElement.setAttribute("data-club",m[1])}catch(e){}})()`;

/** <html data-club> 을 바꾼다 (브라우저에서만 호출) */
export function applyClubTheme(slug: string | null) {
  const root = document.documentElement;
  if (slug) root.setAttribute("data-club", slug);
  else root.removeAttribute("data-club");
}

/** 배경색 위에서 읽히는 글자색 (WCAG 상대 휘도 기준) */
export function readableOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45 ? "#111111" : "#FFFFFF";
}
