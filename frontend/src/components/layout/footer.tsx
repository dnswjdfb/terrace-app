import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import type { League } from "@/lib/api/types";

/** 짧은 바닥글: 로고, 리그·주요 링크, 저작권 표시, 숨은 게임 공 */
export function Footer({ leagues }: { leagues: League[] }) {
  const links = [
    ...leagues.map((l) => ({ href: `/leagues/${l.slug}`, label: l.name })),
    { href: "/shop", label: "전체 상품" },
    { href: "/credits", label: "사진 출처" },
  ];
  return (
    <footer className="mt-auto bg-ink text-white">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-6 md:flex-row md:items-center md:justify-between md:px-8">
        <Logo />
        <nav aria-label="바닥글" className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-white/60">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-white">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center justify-between gap-4 md:justify-end">
          <p className="text-[12px] text-white/50">© 2026 TERRACE</p>
          {/* 숨은 링크: 작은 공을 누르면 승부차기 게임으로 */}
          <Link href="/pk" aria-label="숨은 게임: 승부차기" title="?" className="footer-ball group grid h-7 w-7 place-items-center rounded-full">
            <svg viewBox="-12 -12 24 24" className="h-4 w-4 opacity-40 transition-opacity group-hover:opacity-100" aria-hidden="true">
              <circle r="11" fill="#fff" />
              <path d="M0 -4 L3.8 -1.2 L2.3 3.2 L-2.3 3.2 L-3.8 -1.2Z" fill="#111" />
              <path d="M0 -4V-10.5M3.8 -1.2L9.8 -3.4M2.3 3.2L6 9M-2.3 3.2L-6 9M-3.8 -1.2L-9.8 -3.4" stroke="#111" strokeWidth="1" />
            </svg>
          </Link>
        </div>
      </div>
    </footer>
  );
}
