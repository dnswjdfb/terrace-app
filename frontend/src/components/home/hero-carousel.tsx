"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Crest } from "@/components/brand/crest";
import { KitRenderer } from "@/components/kit/kit-renderer";
import type { FeaturedPlayer, ProductSummary } from "@/lib/api/types";
import { formatPrice, KIT_EN, kitLabel } from "@/lib/format";

export type HeroSlide = {
  product: ProductSummary;
  /** 마킹 바로가기에 쓸 선수 (없으면 버튼을 숨김) */
  player?: FeaturedPlayer["player"];
  /** 검은 배지 글자, 예: "Kit of the Month" */
  badge: string;
  /** 배지 옆 설명, 예: "12월의 유니폼" */
  label: string;
  /** 사진에서 뽑은 유니폼 색 (없으면 클럽 색) */
  palette?: { main: string; second: string | null };
};

/** 밝은 유니폼이면 true (글자를 검게) */
function isLight(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.6;
}

/** 유니폼 색으로 만든 바탕: 주색을 깊게 깔고, 사진 뒤에 두 번째 색이 은은하게 번진다 */
function backdrop(main: string, second: string | null) {
  const glow = second ?? (isLight(main) ? "#ffffff" : main);
  return [
    `radial-gradient(55% 85% at 80% 50%, color-mix(in srgb, ${glow} 70%, transparent) 0%, transparent 70%)`,
    "repeating-linear-gradient(115deg, rgb(255 255 255 / 0.05) 0 2px, transparent 2px 22px)",
    isLight(main)
      ? `linear-gradient(115deg, color-mix(in srgb, ${main} 92%, #000) 0%, ${main} 50%, #ffffff 100%)`
      : `linear-gradient(115deg, color-mix(in srgb, ${main} 72%, #000) 0%, ${main} 55%, color-mix(in srgb, ${main} 85%, #fff) 100%)`,
  ].join(", ");
}

const INTERVAL = 5000; // 한 장이 머무는 시간(ms)

/**
 * 첫 화면 슬라이드: 몇 초마다 자동으로 넘어가고, 화살표·점·스와이프·방향키로 직접 넘길 수 있다.
 * 바탕색은 지금 보이는 클럽 색으로 부드럽게 바뀐다. 마우스를 올리거나 포커스가 있으면 멈춘다.
 */
export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false); // 마우스·포커스로 잠시 멈춤
  const [stopped, setStopped] = useState(false); // 일시정지 버튼으로 멈춤
  const swipe = useRef<number | null>(null);
  const n = slides.length;

  const go = useCallback((i: number) => setIndex(((i % n) + n) % n), [n]);
  const running = !paused && !stopped && n > 1;

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => go(index + 1), INTERVAL);
    return () => clearTimeout(t);
  }, [index, running, go]);

  const s = slides[index];
  const p = s.product;
  const colors = (sl: HeroSlide) => sl.palette ?? { main: sl.product.club.brand, second: sl.product.club.accent };
  const dark = !isLight(colors(s).main);
  const btn = dark ? "carousel-btn carousel-btn-dark" : "carousel-btn";

  return (
    <section
      className={`hero-carousel relative isolate overflow-hidden ${dark ? "text-white" : "text-ink"}`}
      aria-roledescription="carousel"
      aria-label="추천 유니폼"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(index - 1);
        if (e.key === "ArrowRight") go(index + 1);
      }}
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse") swipe.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (swipe.current === null) return;
        const dx = e.clientX - swipe.current;
        swipe.current = null;
        if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
      }}
    >
      {/* 장마다 바탕을 겹쳐 두고 지금 장만 보이게 해서 색이 부드럽게 바뀐다 */}
      {slides.map((sl, i) => (
        <div
          key={sl.product.slug}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 -z-10 transition-opacity duration-1000 ease-out ${i === index ? "opacity-100" : "opacity-0"}`}
          style={{ background: backdrop(colors(sl).main, colors(sl).second) }}
        />
      ))}

      <div className="mx-auto grid max-w-[1200px] grid-cols-[1fr_42%] items-center gap-4 px-4 py-5 sm:grid-cols-[1fr_300px] sm:gap-8 sm:py-8 md:px-8 lg:grid-cols-[1fr_380px] lg:gap-12 lg:py-10">
        {/* 글: 슬라이드가 바뀔 때마다 다시 떠오른다 */}
        <div key={index} className="min-w-0" aria-live={running ? "off" : "polite"}>
          <p className="hero-rise flex flex-wrap items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] uppercase sm:gap-2 sm:text-[12px] sm:tracking-[0.16em]">
            <span className={`rounded-full px-2.5 py-0.5 sm:px-3 sm:py-1 ${dark ? "bg-white text-ink" : "bg-ink text-white"}`}>{s.badge}</span>
            <span className="hidden opacity-70 sm:inline">{s.label}</span>
          </p>
          <div className="hero-rise mt-3 flex items-center gap-2 sm:mt-4 sm:gap-2.5" style={{ "--d": "60ms" } as React.CSSProperties}>
            <Crest club={p.club} size={24} />
            <span className="truncate text-[13px] font-semibold sm:text-[15px]">{p.club.name}</span>
          </div>
          <h1 className="hero-rise headline mt-1.5 text-[30px] leading-[0.95] sm:mt-2 sm:text-[60px] sm:leading-none xl:text-[72px]" style={{ "--d": "110ms" } as React.CSSProperties}>
            26/27 {KIT_EN[p.kitType]} Jersey
          </h1>
          <p className="hero-rise mt-3 hidden max-w-md text-[15px] leading-relaxed opacity-80 sm:block" style={{ "--d": "160ms" } as React.CSSProperties}>
            {p.club.nameKo}의 26/27 시즌 {kitLabel(p.kitType)} 유니폼.
            {s.player && ` ${s.player.printName} ${s.player.number} 마킹도 한 번에 담을 수 있어요.`}
          </p>
          <p className="hero-rise mt-2 flex flex-wrap items-baseline gap-x-2 sm:mt-4 sm:gap-3" style={{ "--d": "200ms" } as React.CSSProperties}>
            <span className="text-[17px] font-bold sm:text-[22px]">{formatPrice(p.salePrice ?? p.price)}</span>
            {p.salePrice && <span className="text-[13px] line-through sm:text-[15px] opacity-60">{formatPrice(p.price)}</span>}
          </p>
          <div className="hero-rise mt-3 flex flex-wrap gap-2.5 sm:mt-5" style={{ "--d": "240ms" } as React.CSSProperties}>
            <Link href={`/products/${p.slug}`} className={`rounded-full px-4 py-2 text-[13px] font-semibold sm:px-6 sm:py-2.5 sm:text-[14px] ${dark ? "bg-white text-ink hover:bg-white/85" : "bg-ink text-white hover:bg-ink/85"}`}>
              자세히 보기
            </Link>
            {s.player && (
              <Link
                href={`/products/${p.slug}?player=${s.player.number}`}
                className={`hidden rounded-full border px-6 py-2.5 text-[14px] font-semibold sm:inline-block ${dark ? "border-white/80 hover:bg-white hover:text-ink" : "border-ink hover:bg-ink hover:text-white"}`}
              >
                {s.player.printName} {s.player.number} 마킹으로
              </Link>
            )}
          </div>
        </div>

        {/* 사진: 모든 장을 겹쳐 두고 지금 장만 보이게 (넘길 때 겹쳐 사라짐) */}
        <Link
          href={`/products/${p.slug}`}
          className="relative mx-auto block aspect-[4/5] w-full overflow-hidden rounded-xl bg-surface shadow-[0_20px_50px_-25px_rgb(0_0_0/0.6)] ring-1 ring-black/5 sm:rounded-2xl sm:shadow-[0_30px_70px_-25px_rgb(0_0_0/0.6)]"
          aria-label={`${p.club.nameKo} ${kitLabel(p.kitType)} 유니폼 보기`}
        >
          {slides.map((sl, i) => (
            <div
              key={sl.product.slug}
              className={`absolute inset-0 transition-[opacity,transform] duration-700 ease-out ${i === index ? "scale-100 opacity-100" : "scale-[1.03] opacity-0"}`}
              aria-hidden={i !== index}
            >
              {sl.product.image ? (
                <Image src={sl.product.image.url} alt={sl.product.image.alt} fill priority={i === 0} sizes="(min-width: 1024px) 380px, (min-width: 640px) 300px, 42vw" className="object-cover" />
              ) : (
                <KitRenderer id={`hero-${i}`} kit={sl.product.kit} className="absolute inset-0 m-auto w-[78%]" />
              )}
            </div>
          ))}
        </Link>
      </div>

      {/* 휴대폰: 사진 대신 자리를 덜 차지하는 "1 / 6" 표시 (누르면 자동 넘김 멈춤·다시 시작) */}
      {n > 1 && (
        <button
          type="button"
          onClick={() => setStopped((v) => !v)}
          aria-label={stopped ? "자동 넘김 다시 시작" : "자동 넘김 멈춤"}
          className="absolute right-6 bottom-7 z-10 flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white tabular-nums backdrop-blur-sm sm:hidden"
        >
          {index + 1} / {n}
          <svg viewBox="0 0 24 24" className="h-2.5 w-2.5" fill="currentColor" aria-hidden="true">
            <path d={stopped ? "M7 4l13 8-13 8z" : "M6 4h4v16H6zM14 4h4v16h-4z"} />
          </svg>
        </button>
      )}

      {/* 넘기기: 화살표 + 진행 막대가 있는 점 + 일시정지 */}
      {n > 1 && (
        <div className="mx-auto hidden max-w-[1200px] items-center gap-3 px-4 pb-6 sm:flex md:px-8">
          <button type="button" onClick={() => go(index - 1)} aria-label="이전 슬라이드" className={btn}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <ol className="flex items-center gap-1.5">
            {slides.map((sl, i) => (
              <li key={sl.product.slug}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`${i + 1}번째 슬라이드: ${sl.product.club.nameKo}`}
                  aria-current={i === index}
                  className={`relative block h-1.5 overflow-hidden rounded-full bg-current/25 transition-[width] duration-300 ${i === index ? "w-10" : "w-4 hover:bg-current/50"}`}
                >
                  {i === index && (
                    <span
                      key={`${index}-${running}`}
                      className={`absolute inset-y-0 left-0 rounded-full bg-current ${running ? "carousel-progress" : "w-full"}`}
                      style={{ animationDuration: `${INTERVAL}ms` }}
                    />
                  )}
                </button>
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => go(index + 1)} aria-label="다음 슬라이드" className={btn}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setStopped((v) => !v)}
            aria-label={stopped ? "자동 넘김 다시 시작" : "자동 넘김 멈춤"}
            className={`${btn} ml-1`}
          >
            {stopped ? (
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
                <path d="M7 4l13 8-13 8z" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
                <path d="M6 4h4v16H6zM14 4h4v16h-4z" />
              </svg>
            )}
          </button>
          <span className="ml-auto text-[13px] font-semibold tabular-nums opacity-70">
            {String(index + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
          </span>
        </div>
      )}
    </section>
  );
}
