"use client";

import { useState } from "react";
import { ProductCard } from "@/components/product/product-card";
import type { ProductSummary } from "@/lib/api/types";

const COUNT = 4;

/**
 * 오늘의 추천: 서버가 고른 후보(pool) 중 처음 4개를 보여 주고,
 * "다른 추천 보기"를 누르면 후보 안에서 겹치지 않게 새로 4개를 뽑는다.
 */
export function DailyPicks({ pool }: { pool: ProductSummary[] }) {
  const [picks, setPicks] = useState(() => pool.slice(0, COUNT));
  const [round, setRound] = useState(0);

  const shuffle = () => {
    const shown = new Set(picks.map((p) => p.slug));
    const rest = pool.filter((p) => !shown.has(p.slug));
    const next = [...rest].sort(() => Math.random() - 0.5).slice(0, COUNT);
    setPicks(next.length === COUNT ? next : pool.slice(0, COUNT));
    setRound((r) => r + 1);
  };

  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="headline text-[28px] md:text-[44px]">Today&apos;s Picks</h2>
          <p className="mt-1 text-[13px] text-muted md:text-[14px]">들어올 때마다 바뀌는 오늘의 추천 유니폼</p>
        </div>
        <button
          type="button"
          onClick={shuffle}
          className="group flex shrink-0 items-center gap-2 rounded-full border border-line px-3.5 py-2 text-[13px] font-semibold hover:border-ink md:px-5 md:py-2.5 md:text-[14px]"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4 transition-transform duration-500 group-hover:rotate-180"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 12a8 8 0 0114-5.3M20 12a8 8 0 01-14 5.3M18 3v4h-4M6 21v-4h4" />
          </svg>
          다른 추천 보기
        </button>
      </div>
      <ul key={round} className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 md:gap-x-4" aria-live="polite">
        {picks.map((p, i) => (
          <li key={p.slug} className="pick-in" style={{ "--d": `${i * 70}ms` } as React.CSSProperties}>
            <ProductCard product={p} />
          </li>
        ))}
      </ul>
    </div>
  );
}
