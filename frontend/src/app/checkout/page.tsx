import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CheckoutForm, type DirectItem } from "@/components/checkout/checkout-form";
import { serverApi } from "@/lib/api/server";
import type { Address, Cart } from "@/lib/api/types";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "주문하기" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function CheckoutPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:py-14">
      <h1 className="headline text-[34px] md:text-[56px]">Checkout</h1>
      <div className="mt-8">
        <Suspense fallback={<div className="h-96 animate-pulse bg-surface" />}>
          <CheckoutLoader searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** 상품 상세의 "바로 구매": /checkout?buy={variantId}&qty=1&name=SON&number=7 */
function directItemFrom(sp: Awaited<SearchParams>): DirectItem | null {
  const variantId = one(sp.buy);
  if (!variantId) return null;
  const quantity = Number(one(sp.qty) ?? 1);
  const number = one(sp.number);
  return {
    variantId,
    quantity: Number.isInteger(quantity) && quantity > 0 ? quantity : 1,
    printName: one(sp.name) || null,
    printNumber: number ? Number(number) : null,
  };
}

async function CheckoutLoader({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const direct = directItemFrom(sp);
  const query = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (v == null ? [] : [[k, String(one(v))]])));
  await requireUser(query.size ? `/checkout?${query}` : "/checkout");

  const [cart, addresses] = await Promise.all([
    direct
      ? serverApi<Cart>("/orders/quote", { auth: true, method: "POST", body: { items: [direct] } }).catch(() => null)
      : serverApi<Cart>("/cart", { auth: true }),
    serverApi<{ items: Address[] }>("/addresses", { auth: true }).then((r) => r.items),
  ]);
  if (!cart || cart.items.length === 0) redirect("/cart");
  return <CheckoutForm cart={cart} addresses={addresses} direct={direct ?? undefined} />;
}
