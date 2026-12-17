"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { League } from "@/lib/api/types";

/* 휴대폰 전용 내비게이션 (md 미만에서만 보임)
 * - CategoryTabs: 헤더 아래에서 옆으로 넘기는 탭 메뉴
 * - BottomTabBar: 화면 아래에 고정된 탭바 */

export function CategoryTabsLive({ leagues }: { leagues: League[] }) {
  const pathname = usePathname();
  const sp = useSearchParams();
  const current = pathname === "/shop" ? `/shop${sp.get("retro") ? "?retro=1" : sp.get("sale") ? "?sale=1" : ""}` : pathname;
  return <CategoryTabs leagues={leagues} current={current} />;
}

/** current 가 null 이면 서버 미리 그리기용 (아무 탭도 선택하지 않음) */
export function CategoryTabs({ leagues, current }: { leagues: League[]; current: string | null }) {
  const tabs = [
    { href: "/", label: "홈" },
    ...leagues.map((l) => ({ href: `/leagues/${l.slug}`, label: l.name })),
    { href: "/shop", label: "전체" },
    { href: "/shop?retro=1", label: "Retro" },
    { href: "/shop?sale=1", label: "Sale", sale: true },
  ];
  return (
    <nav aria-label="카테고리" className="no-scrollbar -mb-px flex gap-5 overflow-x-auto px-4 md:hidden">
      {tabs.map((t) => {
        const active = current === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 border-b-2 py-2.5 text-[14px] whitespace-nowrap ${
              active ? "border-ink font-bold text-ink" : `border-transparent ${t.sale ? "text-danger" : "text-muted"}`
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

const ICONS = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  shop: "M8 4l4 2 4-2 4 3-2 4h-2v9H8v-9H6L4 7l4-3z",
  search: "M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4",
  bag: "M5 8h14l-1 12H6L5 8zM9 8V6a3 3 0 016 0v2",
  my: "M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6",
};

const ITEMS = [
  { href: "/", label: "홈", icon: ICONS.home, match: (p: string) => p === "/" },
  { href: "/shop", label: "쇼핑", icon: ICONS.shop, match: (p: string) => /^\/(shop|leagues|clubs)/.test(p) },
  { href: "/search", label: "검색", icon: ICONS.search, match: (p: string) => p.startsWith("/search") },
  { href: "/cart", label: "장바구니", icon: ICONS.bag, match: (p: string) => p.startsWith("/cart") },
  { href: "/mypage", label: "MY", icon: ICONS.my, match: (p: string) => /^\/(mypage|orders|login|signup)/.test(p) },
];

/** 결제·게임 화면에는 탭바를 두지 않는다 */
const HIDDEN_ON = /^\/(checkout|pk)(\/|$)/;

export function BottomTabBar() {
  const pathname = usePathname();
  if (HIDDEN_ON.test(pathname)) return null;
  // 상품 상세: 탭바 대신 화면 아래에 고정된 구매 바가 있다. 그 높이만큼만 비워 둔다
  if (pathname.startsWith("/products/")) {
    return <div className="h-[calc(76px+env(safe-area-inset-bottom))] bg-ink md:hidden" aria-hidden="true" />;
  }
  return (
    <>
      {/* 탭바가 바닥글을 가리지 않도록 같은 높이만큼 자리를 비운다 */}
      <div className="h-[calc(56px+env(safe-area-inset-bottom))] bg-ink md:hidden" aria-hidden="true" />
      <nav
        aria-label="하단 메뉴"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-chalk/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <ul className="grid h-14 grid-cols-5">
          {ITEMS.map((it) => {
            const active = it.match(pathname);
            return (
              <li key={it.href}>
                <Link
                  href={it.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-full flex-col items-center justify-center gap-0.5 text-[10px] ${active ? "font-bold text-ink" : "text-muted"}`}
                >
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={active ? 2 : 1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={it.icon} />
                  </svg>
                  {it.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
