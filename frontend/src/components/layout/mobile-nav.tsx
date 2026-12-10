"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Crest } from "@/components/brand/crest";
import type { League } from "@/lib/api/types";

/** 현재 주소를 읽는 버전. 주소는 요청 시점에만 알 수 있어서 Suspense 안에서 쓴다 */
export function MobileNavLive({ leagues }: { leagues: League[] }) {
  return <MobileNav leagues={leagues} pathname={usePathname()} />;
}

/** 모바일·태블릿 메뉴: 버튼을 누르면 리그별 클럽 목록이 열린다. pathname 이 null 이면 서버 미리 그리기용 */
export function MobileNav({ leagues, pathname }: { leagues: League[]; pathname: string | null }) {
  // 연 페이지 주소를 기억해 두고, 페이지를 옮기면 자동으로 닫힌 것으로 본다
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn !== null && openOn === (pathname ?? "");
  const setOpen = (v: boolean) => setOpenOn(v ? (pathname ?? "") : null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label="메뉴 열기"
        className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full hover:bg-paper-deep"
      >
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M3 7h18M3 12h18M3 17h18" />
        </svg>
      </button>

      {open && (
        <div id="mobile-menu" role="dialog" aria-modal="true" aria-label="메뉴" className="fixed inset-0 z-50 flex">
          <button type="button" aria-label="메뉴 닫기" className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="menu-in relative flex w-[min(90vw,400px)] flex-col overflow-y-auto bg-chalk">
            <div className="flex h-16 items-center justify-end border-b border-line px-4">
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="메뉴 닫기"
                className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-paper-deep"
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            {leagues.map((l) => (
              <details key={l.slug} className="group border-b border-line" open={l.clubs.some((c) => pathname === `/clubs/${c.slug}`)}>
                <summary className="flex cursor-pointer list-none items-center justify-between px-6 py-5">
                  <span className="headline text-[28px]">{l.name}</span>
                  <svg viewBox="0 0 24 24" className="h-5 w-5 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </summary>
                <div className="px-6 pb-6">
                  <Link href={`/leagues/${l.slug}`} className="text-[14px] font-semibold underline underline-offset-4">
                    {l.nameKo} 전체 보기
                  </Link>
                  <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-[14px] font-medium">
                    {l.clubs.map((c) => (
                      <li key={c.slug}>
                        <Link href={`/clubs/${c.slug}`} className="flex items-center gap-2.5">
                          <Crest club={c} size={24} />
                          <span className="truncate">{c.nameKo}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
            ))}
            <div className="flex flex-col gap-4 px-6 py-6 text-[18px] font-semibold">
              <Link href="/shop">전체 상품</Link>
              <Link href="/shop?retro=1">레트로</Link>
              <Link href="/shop?sale=1" className="text-danger">
                Sale
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
