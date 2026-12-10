import { formatPrice } from "@/lib/format";

export function OrderSummary({
  itemsTotal,
  discount = 0,
  shippingFee,
  total,
}: {
  itemsTotal: number;
  discount?: number;
  shippingFee: number;
  total: number;
}) {
  return (
    <dl className="space-y-2.5 border border-line p-5 text-sm">
      <div className="flex justify-between">
        <dt className="text-muted">상품 금액</dt>
        <dd>{formatPrice(itemsTotal)}</dd>
      </div>
      {discount > 0 && (
        <div className="flex justify-between">
          <dt className="text-muted">쿠폰 할인</dt>
          <dd className="text-danger">−{formatPrice(discount)}</dd>
        </div>
      )}
      <div className="flex justify-between">
        <dt className="text-muted">배송비</dt>
        <dd>{shippingFee === 0 ? "무료" : formatPrice(shippingFee)}</dd>
      </div>
      <div className="flex justify-between border-t border-line pt-3 text-base font-bold">
        <dt>결제 금액</dt>
        <dd>{formatPrice(total)}</dd>
      </div>
    </dl>
  );
}
