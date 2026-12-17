import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import type { League } from "@/lib/api/types";
import { LeagueNav, LeagueNavLive } from "./league-nav";
import { MobileNav, MobileNavLive } from "./mobile-nav";
import { CategoryTabs, CategoryTabsLive } from "./mobile-tabs";
import { SearchButton } from "@/components/search/search-button";
import { UserMenu, UserMenuSkeleton } from "./user-menu";

export function Header({ leagues }: { leagues: League[] }) {
  return (
    <>
      {/* 프로모션 띠 */}
      <div className="bg-ink text-white">
        <p className="mx-auto max-w-[1440px] px-4 py-2 text-center text-[12px] font-medium">
          5만 원 이상 무료배송 · 첫 주문 10% 할인 코드 <span className="font-bold">WELCOME10</span>
        </p>
      </div>
      <header className="sticky top-0 z-30 border-b border-line bg-chalk">
        <div className="relative mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 md:px-8">
          <div className="flex items-center gap-2">
            <Suspense fallback={<MobileNav leagues={leagues} pathname={null} />}>
              <MobileNavLive leagues={leagues} />
            </Suspense>
            <Link href="/" aria-label="TERRACE 홈" className="text-ink">
              <Logo />
            </Link>
          </div>

          {/* 데스크톱 리그 메뉴 (가운데) */}
          <Suspense fallback={<LeagueNav leagues={leagues} pathname={null} />}>
            <LeagueNavLive leagues={leagues} />
          </Suspense>

          <div className="flex items-center gap-1">
            <SearchButton />
            <Suspense fallback={<UserMenuSkeleton />}>
              <UserMenu />
            </Suspense>
          </div>
        </div>
        {/* 휴대폰: 옆으로 넘기는 카테고리 탭 */}
        <Suspense fallback={<CategoryTabs leagues={leagues} current={null} />}>
          <CategoryTabsLive leagues={leagues} />
        </Suspense>
      </header>
    </>
  );
}
