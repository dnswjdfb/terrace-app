"use client";

import { useEffect, useSyncExternalStore } from "react";
import { SectionHead } from "@/components/editorial/section-head";
import type { ProductDetail, ProductSummary } from "@/lib/api/types";
import { ProductCard } from "./product-card";

/** 최근 본 상품: 브라우저(localStorage)에만 저장한다. 로그인과 무관 */
const KEY = "terrace:recent";
const MAX = 12;
const EVENT = "terrace:recent-change";

function read(): ProductSummary[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as ProductSummary[];
  } catch {
    return [];
  }
}

// useSyncExternalStore 는 같은 값이면 같은 참조를 돌려줘야 해서 문자열 기준으로 캐시한다
let cacheRaw: string | null = null;
let cacheList: ProductSummary[] = [];
function snapshot(): ProductSummary[] {
  const raw = localStorage.getItem(KEY);
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    cacheList = read();
  }
  return cacheList;
}
const EMPTY: ProductSummary[] = [];
function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** 상품 상세에 넣으면 본 상품으로 기록한다 */
export function RecordView({ product: p }: { product: ProductDetail }) {
  useEffect(() => {
    const item: ProductSummary = {
      id: p.id,
      slug: p.slug,
      name: p.name,
      season: p.season,
      kitType: p.kitType,
      kit: p.kit,
      price: p.price,
      salePrice: p.salePrice,
      club: {
        slug: p.club.slug,
        name: p.club.name,
        nameKo: p.club.nameKo,
        short: p.club.short,
        brand: p.club.brand,
        accent: p.club.accent,
        crest: p.club.crest,
      },
      image: p.images[0] ?? null,
    };
    const next = [item, ...read().filter((r) => r.slug !== p.slug)].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  }, [p]);
  return null;
}

/** 홈의 "최근 본 상품" 줄. 본 상품이 없으면 아무것도 그리지 않는다 */
export function RecentlyViewed() {
  const items = useSyncExternalStore(subscribe, snapshot, () => EMPTY);
  if (items.length === 0) return null;
  return (
    <section className="mx-auto max-w-[1440px] px-4 pt-16 md:px-8 md:pt-24">
      <div className="flex items-end justify-between gap-4">
        <SectionHead title="Recently Viewed" sub="최근 본 유니폼" />
        <button
          type="button"
          onClick={() => {
            localStorage.removeItem(KEY);
            window.dispatchEvent(new Event(EVENT));
          }}
          className="shrink-0 text-[13px] font-semibold text-muted underline underline-offset-4 hover:text-ink"
        >
          기록 지우기
        </button>
      </div>
      <ul className="no-scrollbar -mx-4 mt-6 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:-mx-8 md:gap-4 md:px-8">
        {items.map((p) => (
          <li key={p.slug} className="w-[44vw] shrink-0 snap-start sm:w-[30vw] md:w-[20vw] lg:w-[calc((1440px-4rem-5rem)/6)] lg:max-w-[16vw]">
            <ProductCard product={p} />
          </li>
        ))}
      </ul>
    </section>
  );
}
