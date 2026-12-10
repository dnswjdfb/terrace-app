import { formatPrice } from "@/lib/format";

/** 할인가가 있으면 정가에 줄을 긋고 할인율을 보여 준다 */
export function Price({
  price,
  salePrice,
  className,
}: {
  price: number;
  salePrice: number | null;
  className?: string;
}) {
  if (!salePrice || salePrice >= price) {
    return <p className={`font-semibold ${className ?? ""}`}>{formatPrice(price)}</p>;
  }
  const rate = Math.round(((price - salePrice) / price) * 100);
  return (
    <p className={`flex flex-wrap items-baseline gap-x-2 ${className ?? ""}`}>
      <span className="font-semibold">{formatPrice(salePrice)}</span>
      <span className="text-muted line-through">{formatPrice(price)}</span>
      <span className="font-semibold text-pitch">{rate}% 할인</span>
    </p>
  );
}
