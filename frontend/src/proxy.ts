import { NextResponse, type NextRequest } from "next/server";

// 쿠키가 있는지만 보고 빠르게 판단하는 1차 검사.
// 쿠키가 유효한지(위조, 만료)는 백엔드가 모든 요청에서 검사하고,
// 무효하면 각 페이지가 다시 /login 으로 보낸다.
const SESSION_COOKIE = "terrace_session";

export function proxy(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;

  // 예전 주소(/?club=arsenal)는 클럽 페이지로 보낸다
  if (pathname === "/") {
    const club = searchParams.get("club");
    if (club && /^[a-z-]{1,50}$/.test(club)) return NextResponse.redirect(new URL(`/clubs/${club}`, req.nextUrl), 308);
    return NextResponse.next();
  }

  if (req.cookies.has(SESSION_COOKIE)) return NextResponse.next();

  const url = new URL("/login", req.nextUrl);
  url.searchParams.set("next", pathname + req.nextUrl.search);
  return NextResponse.redirect(url);
}

// 로그인이 필요한 페이지 + 예전 홈 주소
export const config = {
  matcher: ["/", "/mypage/:path*", "/cart", "/checkout", "/orders/:path*"],
};
