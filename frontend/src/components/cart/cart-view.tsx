"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ProductVisual } from "@/components/product/product-card";
import { clientApi, type ClientApiError } from "@/lib/api/client";
import type { Cart } from "@/lib/api/types";
import { EDITION_LABEL, formatPrice } from "@/lib/format";
import { OrderSummary } from "./order-summary";

export function CartView({ initial }: { initial: Cart }) {
  const router = useRouter();
  const [cart, setCart] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function run(path: string, method: "PATCH" | "DELETE", body?: unknown) {
    setError(null);
    start(async () => {
      try {
        setCart(await clientApi<Cart>(path, { method, body }));
        router.refresh(); // 헤더의 장바구니 개수 갱신
      } catch (e) {
        setError((e as ClientApiError).message);
      }
    });
  }

  if (cart.items.length === 0) {
    return (
      <div className="border-y border-line py-20 text-center">
        <p className="text-muted">장바구니가 비어 있어요.</p>
        <Link href="/" className="mt-5 inline-block border border-ink px-6 py-3 text-sm font-semibold hover:bg-ink hover:text-chalk">
          쇼핑하러 가기
        </Link>
      </div>
    );
  }

  const blocked = cart.items.some((i) => !i.available);

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
      <div>
        {error && (
          <p role="alert" className="mb-4 bg-danger/10 px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}
        <ul className={`divide-y divide-line border-y border-line ${pending ? "opacity-60" : ""}`}>
          {cart.items.map((item) => (
            <li key={item.id} className="grid grid-cols-[88px_1fr] gap-4 py-5 sm:grid-cols-[112px_1fr]">
              <Link href={`/products/${item.product.slug}`} className="relative aspect-[4/5] bg-surface">
                <ProductVisual product={item.product} idPrefix={`cart-${item.id}-`} />
              </Link>
              <div className="flex min-w-0 flex-col gap-1 text-[13px]">
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/products/${item.product.slug}`} className="font-semibold hover:underline underline-offset-4">
                    {item.product.name}
                  </Link>
                  <button
                    type="button"
                    onClick={() => run(`/cart/items/${item.id}`, "DELETE")}
                    className="shrink-0 text-muted hover:text-ink"
                    aria-label={`${item.product.name} 삭제`}
                  >
                    삭제
                  </button>
                </div>
                <p className="text-muted">
                  {EDITION_LABEL[item.variant.edition]} · {item.variant.size}
                  {(item.printName || item.printNumber != null) &&
                    ` · 마킹 ${[item.printName, item.printNumber].filter((v) => v != null).join(" ")}`}
                </p>
                <p className="text-muted">
                  {formatPrice(item.unitPrice)}
                  {item.printPrice > 0 && ` + 마킹 ${formatPrice(item.printPrice)}`}
                </p>
                {!item.available && (
                  <p className="text-danger">재고가 부족해요. (남은 수량 {item.variant.stock}개)</p>
                )}
                <div className="mt-auto flex items-center justify-between pt-2">
                  <div className="flex items-center border border-line">
                    <button
                      type="button"
                      aria-label="수량 줄이기"
                      disabled={pending || item.quantity <= 1}
                      onClick={() => run(`/cart/items/${item.id}`, "PATCH", { quantity: item.quantity - 1 })}
                      className="h-8 w-8 hover:bg-surface disabled:opacity-40"
                    >
                      −
                    </button>
                    <span className="w-8 text-center font-semibold">{item.quantity}</span>
                    <button
                      type="button"
                      aria-label="수량 늘리기"
                      disabled={pending || item.quantity >= Math.min(10, item.variant.stock)}
                      onClick={() => run(`/cart/items/${item.id}`, "PATCH", { quantity: item.quantity + 1 })}
                      className="h-8 w-8 hover:bg-surface disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>
                  <p className="text-[15px] font-bold">{formatPrice(item.lineTotal)}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <aside className="h-fit space-y-4 lg:sticky lg:top-44">
        <OrderSummary itemsTotal={cart.summary.itemsTotal} shippingFee={cart.summary.shippingFee} total={cart.summary.total} />
        {blocked ? (
          <p className="text-[13px] text-danger">재고가 부족한 상품의 수량을 줄이거나 삭제해 주세요.</p>
        ) : (
          <Link
            href="/checkout"
            className="theme-fade block w-full rounded-full bg-club py-4 text-center font-semibold text-club-fg hover:opacity-90"
          >
            주문하기
          </Link>
        )}
      </aside>
    </div>
  );
}
