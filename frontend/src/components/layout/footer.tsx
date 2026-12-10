import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import type { League } from "@/lib/api/types";

/** 쇼핑몰 공통 혜택 (바닥글 맨 위 띠) */
const BENEFITS = [
  { title: "100% 정품", text: "구단 공식 라이선스", icon: "M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3zm-3 9l2 2 4-4" },
  { title: "무료 배송", text: "5만 원 이상 주문", icon: "M3 7h11v8H3zM14 10h4l3 3v2h-7M7 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm10 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" },
  { title: "선수 마킹", text: "1군 명단에서 바로 선택", icon: "M8 4l4 2 4-2 4 3-2 4h-2v9H8v-9H6L4 7l4-3z" },
  { title: "30일 교환·반품", text: "마킹 없는 상품 기준", icon: "M4 12a8 8 0 0114-5.3M20 12a8 8 0 01-14 5.3M18 3v4h-4M6 21v-4h4" },
];

export function Footer({ leagues }: { leagues: League[] }) {
  return (
    <footer className="mt-auto bg-ink text-white">
      <div className="border-b border-white/10">
        <ul className="mx-auto grid max-w-[1440px] grid-cols-2 gap-y-5 px-4 py-7 md:grid-cols-4 md:px-8">
          {BENEFITS.map((b) => (
            <li key={b.title} className="flex items-center gap-3">
              <svg viewBox="0 0 24 24" className="h-7 w-7 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={b.icon} />
              </svg>
              <span className="leading-tight">
                <span className="block text-[14px] font-semibold">{b.title}</span>
                <span className="block text-[12px] text-white/55">{b.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="mx-auto grid max-w-[1440px] gap-10 px-4 py-14 md:grid-cols-[1.3fr_repeat(3,1fr)] md:px-8">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-sm text-[13px] leading-relaxed text-white/60">
            TERRACE는 비상업적 포트폴리오 프로젝트입니다. 각 리그·축구 클럽과 관련이 없고 실제로 판매하지 않습니다. 클럽
            엠블럼과 상품 사진은 각 권리자의 것이며, 배포하지 않는 로컬 실행에서만 표시합니다.
          </p>
          <Link href="/credits" className="inline-block text-[13px] font-semibold underline underline-offset-4">
            사진 출처 · 라이선스
          </Link>
        </div>
        {leagues.map((l) => (
          <div key={l.slug}>
            <Link href={`/leagues/${l.slug}`} className="text-[14px] font-bold uppercase hover:text-white/70">
              {l.name}
            </Link>
            <ul className="mt-4 columns-2 gap-4 text-[13px] text-white/60">
              {l.clubs.map((c) => (
                <li key={c.slug} className="mb-2">
                  <Link href={`/clubs/${c.slug}`} className="hover:text-white">
                    {c.nameKo}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-5 md:px-8">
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
