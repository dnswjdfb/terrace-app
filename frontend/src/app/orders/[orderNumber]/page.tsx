import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrderSummary } from "@/components/cart/order-summary";
import { CancelOrderButton } from "@/components/checkout/cancel-order-button";
import { ApiError, serverApi } from "@/lib/api/server";
import type { Order } from "@/lib/api/types";
import { requireUser } from "@/lib/auth";
import { EDITION_LABEL, formatDate, formatPrice, ORDER_STATUS_LABEL } from "@/lib/format";

export const metadata: Metadata = { title: "주문 상세" };

export default function OrderPage({ params, searchParams }: PageProps<"/orders/[orderNumber]">) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-10 md:py-14">
      <Suspense fallback={<div className="h-96 animate-pulse bg-surface" />}>
        <OrderView params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function OrderView({
  params,
  searchParams,
}: {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ orderNumber }, { done }] = await Promise.all([params, searchParams]);
  await requireUser(`/orders/${orderNumber}`);

  let order: Order;
  try {
    order = await serverApi<Order>(`/orders/${encodeURIComponent(orderNumber)}`, { auth: true });
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  const justPaid = done === "1" && order.status === "PAID";

  return (
    <>
      {justPaid ? (
        <div className="theme-fade mb-10 bg-club px-6 py-8 text-club-fg">
          <p className="text-[12px] tracking-[0.18em] uppercase opacity-70">Order complete</p>
          <h1 className="mt-2 text-2xl font-bold">주문이 완료됐어요</h1>
          <p className="mt-1 text-sm opacity-80">주문번호 {order.orderNumber}</p>
        </div>
      ) : (
        <div className="mb-8">
          <h1 className="headline text-[44px] md:text-[56px]">Order</h1>
          <p className="mt-2 text-sm text-muted">
            주문번호 {order.orderNumber} · {formatDate(order.createdAt)}
          </p>
        </div>
      )}

      <p className="mb-4 text-sm">
        상태: <span className="font-semibold">{ORDER_STATUS_LABEL[order.status]}</span>
      </p>

      <ul className="divide-y divide-line border-y border-line text-[13px]">
        {order.items.map((i) => (
          <li key={i.id} className="flex justify-between gap-4 py-4">
            <span>
              <Link href={`/products/${i.productSlug}`} className="font-semibold hover:underline underline-offset-4">
                {i.productName}
              </Link>
              <span className="block text-muted">
                {EDITION_LABEL[i.edition]} · {i.size}
                {(i.printName || i.printNumber != null) &&
                  ` · 마킹 ${[i.printName, i.printNumber].filter((v) => v != null).join(" ")}`}{" "}
                · {i.quantity}개
              </span>
            </span>
            <span className="shrink-0 font-semibold">{formatPrice(i.lineTotal)}</span>
          </li>
        ))}
      </ul>

      <div className="mt-8 grid gap-8 sm:grid-cols-2">
        <section className="text-sm">
          <h2 className="font-bold">배송지</h2>
          <p className="mt-3">
            {order.recipient} · {order.phone}
          </p>
          <p className="mt-1 text-muted">
            ({order.zipCode}) {order.address1} {order.address2}
          </p>
          {order.memo && <p className="mt-1 text-muted">메모: {order.memo}</p>}
        </section>
        <section>
          <OrderSummary
            itemsTotal={order.itemsTotal}
            discount={order.discountAmount}
            shippingFee={order.shippingFee}
            total={order.totalAmount}
          />
          {order.coupon && <p className="mt-2 text-[12px] text-muted">적용 쿠폰: {order.coupon.name}</p>}
        </section>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/mypage" className="border border-ink px-5 py-3 text-sm font-semibold hover:bg-ink hover:text-chalk">
          주문 내역
        </Link>
        <Link href="/" className="border border-line px-5 py-3 text-sm hover:border-ink">
          계속 쇼핑하기
        </Link>
        {["PENDING", "PAID", "PREPARING"].includes(order.status) && <CancelOrderButton orderNumber={order.orderNumber} />}
      </div>
    </>
  );
}
