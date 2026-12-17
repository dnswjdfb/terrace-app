"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Field, FormMessage } from "@/components/auth/field";
import { OrderSummary } from "@/components/cart/order-summary";
import { ClientApiError, clientApi } from "@/lib/api/client";
import type { Address, Cart } from "@/lib/api/types";
import { EDITION_LABEL, formatPrice } from "@/lib/format";

const METHODS = [
  { value: "CARD", label: "신용·체크카드" },
  { value: "TRANSFER", label: "계좌이체" },
  { value: "KAKAOPAY", label: "카카오페이" },
  { value: "NAVERPAY", label: "네이버페이" },
] as const;

/** 바로 구매 항목: 있으면 장바구니 대신 이 상품만 주문한다 */
export type DirectItem = { variantId: string; quantity: number; printName: string | null; printNumber: number | null };

type Preview = { coupon: { code: string; name: string }; discount: number; shippingFee: number; total: number };

export function CheckoutForm({ cart, addresses, direct }: { cart: Cart; addresses: Address[]; direct?: DirectItem }) {
  const items = direct ? [direct] : undefined;
  const router = useRouter();
  const saved = addresses.find((a) => a.isDefault) ?? addresses[0];
  const [couponInput, setCouponInput] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [method, setMethod] = useState<(typeof METHODS)[number]["value"]>("CARD");
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [message, setMessage] = useState<string | undefined>();
  const [pending, start] = useTransition();

  function applyCoupon() {
    setCouponError(null);
    start(async () => {
      try {
        setPreview(await clientApi<Preview>("/orders/coupon-preview", { method: "POST", body: { code: couponInput, items } }));
      } catch (e) {
        setPreview(null);
        const err = e as ClientApiError;
        setCouponError(err.errors?.couponCode?.[0] ?? err.message);
      }
    });
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); // 실패해도 입력값이 지워지지 않도록 action 대신 onSubmit 사용
    const form = new FormData(e.currentTarget);
    setErrors({});
    setMessage(undefined);
    const shipping = {
      recipient: String(form.get("recipient") ?? ""),
      phone: String(form.get("phone") ?? ""),
      zipCode: String(form.get("zipCode") ?? ""),
      address1: String(form.get("address1") ?? ""),
      address2: String(form.get("address2") ?? "") || null,
    };
    start(async () => {
      try {
        // 1) 주문 생성: 금액은 서버가 계산한다
        const order = await clientApi<{ orderNumber: string; totalAmount: number }>("/orders", {
          method: "POST",
          body: { ...shipping, memo: String(form.get("memo") ?? "") || null, couponCode: preview?.coupon.code ?? null, items },
        });
        // 2) 배송지 저장 (선택)
        if (form.get("saveAddress")) {
          await clientApi("/addresses", { method: "POST", body: { ...shipping, isDefault: true } }).catch(() => {});
        }
        // 3) 결제 승인: 서버가 주문 금액과 같은지 다시 확인한다 (지금은 가상 결제)
        await clientApi(`/orders/${order.orderNumber}/pay`, {
          method: "POST",
          body: { amount: order.totalAmount, method },
        });
        router.push(`/orders/${order.orderNumber}?done=1`);
        router.refresh();
      } catch (e) {
        const err = e as ClientApiError;
        setErrors(err.errors ?? {});
        setMessage(err.message);
      }
    });
  }

  const summary = preview
    ? { itemsTotal: cart.summary.itemsTotal, discount: preview.discount, shippingFee: preview.shippingFee, total: preview.total }
    : { itemsTotal: cart.summary.itemsTotal, discount: 0, shippingFee: cart.summary.shippingFee, total: cart.summary.total };

  return (
    <form onSubmit={submit} className="grid gap-10 lg:grid-cols-[1fr_360px]" noValidate>
      <div className="space-y-10">
        <section>
          <h2 className="text-lg font-bold">배송 정보</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="받는 분" name="recipient" autoComplete="name" defaultValue={saved?.recipient} errors={errors.recipient} required />
            <Field
              label="연락처"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="010-1234-5678"
              defaultValue={saved?.phone}
              errors={errors.phone}
              required
            />
            <Field
              label="우편번호"
              name="zipCode"
              inputMode="numeric"
              autoComplete="postal-code"
              placeholder="5자리"
              defaultValue={saved?.zipCode}
              errors={errors.zipCode}
              required
            />
            <div className="hidden sm:block" />
            <div className="sm:col-span-2">
              <Field
                label="주소"
                name="address1"
                autoComplete="address-line1"
                defaultValue={saved?.address1}
                errors={errors.address1}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <Field label="상세 주소" name="address2" autoComplete="address-line2" defaultValue={saved?.address2 ?? ""} />
            </div>
            <div className="sm:col-span-2">
              <Field label="배송 메모" name="memo" placeholder="예: 문 앞에 놓아 주세요" maxLength={200} />
            </div>
          </div>
          {!saved && (
            <label className="mt-4 flex items-center gap-2 text-[13px]">
              <input type="checkbox" name="saveAddress" defaultChecked className="accent-ink" />
              이 배송지를 기본 배송지로 저장
            </label>
          )}
        </section>

        <section>
          <h2 className="text-lg font-bold">
            {direct ? "바로 구매" : "주문 상품"} {cart.summary.count}개
          </h2>
          <ul className="mt-4 divide-y divide-line border-y border-line text-[13px]">
            {cart.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-4 py-3">
                <span>
                  {i.product.name}
                  <span className="block text-muted">
                    {EDITION_LABEL[i.variant.edition]} · {i.variant.size}
                    {(i.printName || i.printNumber != null) &&
                      ` · 마킹 ${[i.printName, i.printNumber].filter((v) => v != null).join(" ")}`}{" "}
                    · {i.quantity}개
                  </span>
                </span>
                <span className="shrink-0 font-semibold">{formatPrice(i.lineTotal)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-bold">결제 수단</h2>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {METHODS.map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => setMethod(m.value)}
                aria-pressed={method === m.value}
                className={`border py-3 text-[13px] ${method === m.value ? "border-ink font-semibold ring-1 ring-ink" : "border-line hover:border-ink"}`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-[12px] text-muted">포트폴리오용 가상 결제예요. 실제로 돈이 나가지 않아요.</p>
        </section>
      </div>

      <aside className="h-fit space-y-4 lg:sticky lg:top-44">
        <div>
          <label htmlFor="coupon" className="mb-1.5 block text-sm font-semibold">
            쿠폰
          </label>
          <div className="flex gap-2">
            <input
              id="coupon"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="쿠폰 코드"
              className="min-w-0 flex-1 border border-line px-3 py-2.5 text-sm uppercase outline-none focus:border-ink"
            />
            <button
              type="button"
              onClick={applyCoupon}
              disabled={pending || !couponInput.trim()}
              className="border border-ink px-4 text-sm font-semibold hover:bg-ink hover:text-chalk disabled:opacity-40"
            >
              적용
            </button>
          </div>
          {couponError && <p className="mt-1.5 text-xs text-danger">{couponError}</p>}
          {preview && (
            <p className="mt-1.5 flex justify-between text-xs text-pitch">
              {preview.coupon.name} 적용됨
              <button type="button" className="text-muted underline" onClick={() => setPreview(null)}>
                해제
              </button>
            </p>
          )}
        </div>

        <OrderSummary {...summary} />
        <FormMessage message={message} />
        <button
          type="submit"
          disabled={pending}
          className="theme-fade w-full rounded-full bg-club py-4 font-semibold text-club-fg hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "처리 중…" : `${formatPrice(summary.total)} 결제하기`}
        </button>
      </aside>
    </form>
  );
}
