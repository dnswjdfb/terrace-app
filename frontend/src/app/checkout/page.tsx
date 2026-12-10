import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { serverApi } from "@/lib/api/server";
import type { Address, Cart } from "@/lib/api/types";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "주문하기" };

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:py-14">
      <h1 className="headline text-[44px] md:text-[56px]">Checkout</h1>
      <div className="mt-8">
        <Suspense fallback={<div className="h-96 animate-pulse bg-surface" />}>
          <CheckoutLoader />
        </Suspense>
      </div>
    </div>
  );
}

async function CheckoutLoader() {
  await requireUser("/checkout");
  const [cart, addresses] = await Promise.all([
    serverApi<Cart>("/cart", { auth: true }),
    serverApi<{ items: Address[] }>("/addresses", { auth: true }).then((r) => r.items),
  ]);
  if (cart.items.length === 0) redirect("/cart");
  return <CheckoutForm cart={cart} addresses={addresses} />;
}
