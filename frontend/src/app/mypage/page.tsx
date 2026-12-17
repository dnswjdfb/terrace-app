import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LogoutButton } from "@/components/layout/logout-button";
import { serverApi } from "@/lib/api/server";
import type { Order } from "@/lib/api/types";
import { requireUser } from "@/lib/auth";
import { formatDate, formatPrice, ORDER_STATUS_LABEL } from "@/lib/format";

export const metadata: Metadata = { title: "마이페이지" };

export default function MyPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-10 md:py-14">
      <h1 className="headline text-[34px] md:text-[56px]">My Page</h1>
      <Suspense fallback={<div className="mt-8 h-40 animate-pulse bg-surface" />}>
        <Profile />
      </Suspense>
    </div>
  );
}

async function Profile() {
  const user = await requireUser("/mypage");
  const orders = await serverApi<{ items: Order[] }>("/orders", { auth: true })
    .then((r) => r.items)
    .catch(() => []);

  return (
    <div className="mt-8 space-y-10">
      <section className="border border-line p-6 sm:p-8">
        <p className="text-2xl font-bold">{user.name}님</p>
        <dl className="mt-6 grid grid-cols-[100px_1fr] gap-y-3 text-sm">
          <dt className="text-muted">이메일</dt>
          <dd>{user.email}</dd>
          <dt className="text-muted">가입일</dt>
          <dd>{formatDate(user.createdAt)}</dd>
        </dl>
      </section>

      <section>
        <h2 className="text-lg font-bold">주문 내역</h2>
        {orders.length === 0 ? (
          <p className="mt-4 border-y border-line py-10 text-center text-sm text-muted">아직 주문한 상품이 없어요.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {orders.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/orders/${o.orderNumber}`}
                  className="flex items-center justify-between gap-4 py-4 text-[13px] hover:bg-surface sm:px-2"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">
                      {o.items[0]?.productName}
                      {o.items.length > 1 && ` 외 ${o.items.length - 1}건`}
                    </span>
                    <span className="text-muted">
                      {formatDate(o.createdAt)} · {o.orderNumber}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block font-semibold">{formatPrice(o.totalAmount)}</span>
                    <span className={o.status === "CANCELED" ? "text-muted" : "text-pitch"}>
                      {ORDER_STATUS_LABEL[o.status]}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <LogoutButton className="text-sm text-muted underline underline-offset-4 hover:text-ink" />
    </div>
  );
}
