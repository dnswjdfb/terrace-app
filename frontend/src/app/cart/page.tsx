import type { Metadata } from "next";
import { Suspense } from "react";
import { CartView } from "@/components/cart/cart-view";
import { serverApi } from "@/lib/api/server";
import type { Cart } from "@/lib/api/types";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "장바구니" };

export default function CartPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:py-14">
      <h1 className="headline text-[34px] md:text-[56px]">Cart</h1>
      <div className="mt-8">
        <Suspense fallback={<div className="h-64 animate-pulse bg-surface" />}>
          <CartLoader />
        </Suspense>
      </div>
    </div>
  );
}

async function CartLoader() {
  await requireUser("/cart");
  const cart = await serverApi<Cart>("/cart", { auth: true });
  return <CartView initial={cart} />;
}
