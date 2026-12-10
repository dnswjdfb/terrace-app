"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Crest } from "@/components/brand/crest";
import type { League } from "@/lib/api/types";

/** 현재 주소를 읽는 버전. 주소는 요청 시점에만 알 수 있어서 Suspense 안에서 쓴다 */
export function LeagueNavLive({ leagues }: { leagues: League[] }) {
  return <LeagueNav leagues={leagues} pathname={usePathname()} />;
}

/**
 * 데스크톱 리그 메뉴. 리그 이름에 마우스를 올리면(또는 키보드로 포커스하면) 클럽 목록이 펼쳐지고,
 * 메뉴 밖으로 나가면 닫힌다. 모바일은 MobileNav 를 쓴다.
 * pathname 이 null 이면 서버 미리 그리기용 (현재 위치 표시 없음)
 */
export function LeagueNav({ leagues, pathname }: { leagues: League[]; pathname: string | null }) {
  // 열린 리그와 연 페이지 주소. 페이지를 옮기면 자동으로 닫힌 것으로 본다
  const [state, setState] = useState<{ slug: string; path: string } | null>(null);
  const open = state && state.path === (pathname ?? "") ? state.slug : null;
  const setOpen = (slug: string | null) => setState(slug ? { slug, path: pathname ?? "" } : null);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const show = (slug: string) => {
    clearTimeout(closeTimer.current);
    setOpen(slug);
  };
  // 메뉴와 패널 사이를 지나갈 때 깜빡이지 않도록 조금 늦게 닫는다
  const hide = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(null), 140);
  };

  const active = leagues.find((l) => l.slug === open);
  const item = "flex h-16 items-center px-4 text-[15px] font-semibold";

  return (
    <nav
      aria-label="리그"
      className="pointer-events-none absolute inset-x-0 top-0 hidden justify-center lg:flex"
      onMouseLeave={hide}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(null);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(null);
      }}
    >
      <ul className="pointer-events-auto flex">
        {leagues.map((l) => {
          const current = pathname === `/leagues/${l.slug}` || l.clubs.some((c) => pathname === `/clubs/${c.slug}`);
          return (
            <li key={l.slug} onMouseEnter={() => show(l.slug)}>
              <Link
                href={`/leagues/${l.slug}`}
                onFocus={() => show(l.slug)}
                aria-expanded={open === l.slug}
                aria-controls="league-menu"
                className={`${item} relative after:absolute after:inset-x-4 after:bottom-0 after:h-[2px] after:bg-ink after:transition-opacity ${
                  open === l.slug || current ? "after:opacity-100" : "after:opacity-0"
                }`}
              >
                {l.name}
              </Link>
            </li>
          );
        })}
        <li onMouseEnter={hide}>
          <Link href="/shop" className={item}>
            전체
          </Link>
        </li>
        <li onMouseEnter={hide}>
          <Link href="/shop?retro=1" className={item}>
            Retro
          </Link>
        </li>
        <li onMouseEnter={hide}>
          <Link href="/shop?sale=1" className={`${item} text-danger`}>
            Sale
          </Link>
        </li>
      </ul>

      {active && (
        <div
          id="league-menu"
          onMouseEnter={() => show(active.slug)}
          className="menu-in pointer-events-auto absolute top-full left-1/2 w-screen -translate-x-1/2 border-y border-line bg-chalk shadow-[0_16px_24px_-16px_rgba(0,0,0,0.15)]"
        >
          <div className="mx-auto grid max-w-[1440px] grid-cols-[1fr_320px] gap-12 px-8 pt-8 pb-10">
            <div>
              <div className="flex items-baseline justify-between border-b border-line pb-3">
                <p className="headline text-[28px]">{active.name}</p>
                <Link
                  href={`/leagues/${active.slug}`}
                  onClick={() => setOpen(null)}
                  className="text-[14px] font-semibold underline underline-offset-4"
                >
                  {active.nameKo} 전체 보기
                </Link>
              </div>
              <ul className="mt-4 grid grid-cols-4 gap-x-6 gap-y-0.5">
                {active.clubs.map((c) => (
                  <li key={c.slug}>
                    <Link
                      href={`/clubs/${c.slug}`}
                      onClick={() => setOpen(null)}
                      className="flex items-center gap-3 rounded-md px-2 py-2 text-[14px] font-medium hover:bg-paper-deep"
                    >
                      <Crest club={c} size={26} />
                      <span className="truncate">{c.nameKo}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            {active.photo && (
              <Link href={`/leagues/${active.slug}`} onClick={() => setOpen(null)} className="group relative block overflow-hidden">
                <div className="relative aspect-[4/5] bg-surface">
                  <Image src={active.photo.url} alt={active.photo.alt} fill sizes="320px" className="object-cover transition duration-500 group-hover:scale-105" />
                </div>
                <span className="absolute bottom-4 left-4 rounded-full bg-chalk px-4 py-2 text-[13px] font-semibold">
                  {active.name} 쇼핑하기
                </span>
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
