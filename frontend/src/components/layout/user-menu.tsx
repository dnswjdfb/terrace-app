import Link from "next/link";
import { getCurrentUser, serverApi } from "@/lib/api/server";
import type { Cart } from "@/lib/api/types";
import { LogoutButton } from "./logout-button";

const iconBtn = "relative flex h-10 w-10 items-center justify-center rounded-full hover:bg-paper-deep";

function BagIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M5 8h14l-1 12H6L5 8z" />
      <path d="M9 8V6a3 3 0 016 0v2" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </svg>
  );
}

export async function UserMenu() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="flex items-center gap-1">
        <Link href="/login" className="hidden px-3 text-[14px] font-semibold hover:text-muted sm:block">
          로그인
        </Link>
        <Link href="/login" aria-label="로그인" className={`${iconBtn} sm:hidden`}>
          <UserIcon />
        </Link>
        <Link href="/cart" aria-label="장바구니" className={iconBtn}>
          <BagIcon />
        </Link>
      </div>
    );
  }

  const count = await serverApi<Cart>("/cart", { auth: true })
    .then((c) => c.summary.count)
    .catch(() => 0);

  return (
    <div className="flex items-center gap-1">
      <Link href="/mypage" className="hidden px-3 text-[14px] font-semibold hover:text-muted md:block">
        {user.name}님
      </Link>
      <Link href="/mypage" aria-label="마이페이지" className={`${iconBtn} md:hidden`}>
        <UserIcon />
      </Link>
      <Link href="/cart" aria-label={`장바구니 ${count}개`} className={iconBtn}>
        <BagIcon />
        {count > 0 && (
          <span className="theme-fade absolute top-1 right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-club px-1 text-[10px] font-bold text-club-fg">
            {count}
          </span>
        )}
      </Link>
      <LogoutButton className="hidden px-2 text-[13px] text-muted hover:text-ink lg:block" />
    </div>
  );
}

export function UserMenuSkeleton() {
  return <div className="h-6 w-20 animate-pulse rounded bg-paper-deep" aria-hidden="true" />;
}
