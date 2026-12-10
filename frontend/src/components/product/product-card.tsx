import Image from "next/image";
import Link from "next/link";
import { KitRenderer } from "@/components/kit/kit-renderer";
import type { ProductSummary } from "@/lib/api/types";
import { KIT_EN, kitLabel } from "@/lib/format";
import { Price } from "./price";

/** 상품 사진이 있으면 사진, 없으면 SVG 유니폼 */
export function ProductVisual({
  product: p,
  idPrefix = "",
  sizes = "(min-width: 1024px) 25vw, 50vw",
  priority = false,
}: {
  product: ProductSummary;
  idPrefix?: string;
  sizes?: string;
  priority?: boolean;
}) {
  if (p.image) {
    return (
      <Image
        src={p.image.url}
        alt={p.image.alt}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
      />
    );
  }
  return <KitRenderer id={`${idPrefix}${p.id}`} kit={p.kit} className="absolute inset-0 m-auto w-[78%]" />;
}

/** 스토어식 상품 카드: 회색 바탕 사진 + 상품명·클럽·가격 */
export function ProductCard({ product: p }: { product: ProductSummary; index?: number }) {
  return (
    <Link href={`/products/${p.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden bg-surface">
        <ProductVisual product={p} />
      </div>
      <div className="mt-3 space-y-0.5 text-[15px] leading-snug">
        {p.salePrice && <p className="text-[14px] font-semibold text-danger">Sale</p>}
        <h2 className="font-semibold">
          {p.club.name} {p.season} {KIT_EN[p.kitType]} Jersey
        </h2>
        <p className="text-muted">
          {p.club.nameKo} · {kitLabel(p.kitType)} 유니폼
        </p>
        <Price price={p.price} salePrice={p.salePrice} className="pt-1.5" />
      </div>
    </Link>
  );
}
