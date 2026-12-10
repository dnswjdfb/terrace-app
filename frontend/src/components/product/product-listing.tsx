import Link from "next/link";
import type { KitType, ProductSummary } from "@/lib/api/types";
import { KIT_TYPES } from "@/lib/format";
import { ProductCard } from "./product-card";

export const SORTS = [
  { value: undefined, label: "추천순" },
  { value: "price-asc", label: "낮은 가격순" },
  { value: "price-desc", label: "높은 가격순" },
] as const;
export type Sort = (typeof SORTS)[number]["value"];

export type ListingState = { kit?: KitType; sort?: Sort };

/** 종류(홈·어웨이·서드) 탭 + 정렬 + 상품 그리드 */
export function ProductListing({
  products,
  state,
  hrefFor,
}: {
  products: ProductSummary[];
  state: ListingState;
  hrefFor: (patch: Partial<ListingState>) => string;
}) {
  const pill = (on: boolean) =>
    `shrink-0 rounded-full border px-5 py-2 text-[14px] font-semibold transition-colors ${
      on ? "border-ink bg-ink text-white" : "border-line bg-chalk hover:border-ink"
    }`;
  return (
    <>
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
          {[{ value: undefined, label: "전체" }, ...KIT_TYPES].map((t) => {
            const on = state.kit === t.value;
            return (
              <Link key={t.label} href={hrefFor({ kit: t.value })} scroll={false} aria-current={on ? "page" : undefined} className={pill(on)}>
                {t.label}
              </Link>
            );
          })}
        </div>
        <div className="flex items-center justify-between gap-5 text-[14px] md:justify-end">
          <p className="text-muted">{products.length}개 상품</p>
          <div className="flex gap-4">
            {SORTS.map((s) => (
              <Link
                key={s.label}
                href={hrefFor({ sort: s.value })}
                scroll={false}
                className={state.sort === s.value ? "font-semibold text-ink underline underline-offset-4" : "text-muted hover:text-ink"}
              >
                {s.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {products.length === 0 ? (
        <p className="py-20 text-center text-[15px] text-muted">조건에 맞는 상품이 없어요.</p>
      ) : (
        <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-4 lg:grid-cols-4">
          {products.map((p) => (
            <li key={p.id}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** 검색 파라미터 하나 꺼내기 */
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** 잘못된 값은 무시한다 */
export function readListingState(raw: Record<string, string | string[] | undefined>): ListingState {
  return {
    kit: KIT_TYPES.find((k) => k.value === one(raw.kit))?.value,
    sort: SORTS.find((s) => s.value === one(raw.sort))?.value,
  };
}

/** 현재 상태 + 바꿀 값으로 주소 만들기 */
export function buildHref(path: string, base: Record<string, string | undefined>, patch: Record<string, string | undefined>) {
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...base, ...patch })) if (v) next.set(k, v);
  const qs = next.toString();
  return qs ? `${path}?${qs}` : path;
}

export function ListingSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="h-10 w-72 animate-pulse rounded-full bg-paper-deep" />
      <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="aspect-[4/5] animate-pulse bg-surface" />
        ))}
      </div>
    </div>
  );
}

export function BackendDown() {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <h1 className="headline text-[40px]">상품을 불러오지 못했어요</h1>
      <p className="mt-3 text-sm text-muted">
        백엔드 서버(localhost:4000)가 실행 중인지 확인해 주세요. 프로젝트 폴더에서 <code>npm run dev</code>로 프론트와
        백엔드를 함께 실행할 수 있어요.
      </p>
    </div>
  );
}
