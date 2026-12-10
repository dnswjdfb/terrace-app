"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Crest } from "@/components/brand/crest";
import { clientApi } from "@/lib/api/client";
import type { SearchResult } from "@/lib/api/types";
import { formatPrice, KIT_EN } from "@/lib/format";

const SUGGEST = ["손흥민", "MBAPPE", "아스널 홈", "레트로", "바르셀로나", "LAMINE YAMAL"];

/** 헤더 검색: 돋보기를 누르면 헤더 아래로 검색 창이 열리고, 치는 동안 선수·유니폼을 바로 보여 준다 */
export function SearchButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // 치는 동안 250ms 쉬면 검색
  useEffect(() => {
    const term = q.trim();
    if (!term) return;
    let alive = true;
    const t = setTimeout(() => {
      clientApi<SearchResult>(`/search?q=${encodeURIComponent(term)}`)
        .then((r) => alive && setResult(r))
        .catch(() => alive && setResult({ products: [], players: [] }));
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q]);

  const close = () => setOpen(false);
  const shown = q.trim() ? result : null;

  return (
    <>
      <button
        type="button"
        aria-label="검색"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-10 w-10 items-center justify-center rounded-full hover:bg-paper-deep"
      >
        <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4-4" />
        </svg>
      </button>

      {open && (
        <div className="menu-in absolute inset-x-0 top-full z-40 border-b border-line bg-chalk shadow-[0_20px_40px_-20px_rgb(0_0_0/0.25)]">
          <div className="mx-auto max-w-[1100px] px-4 py-6 md:px-8">
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                if (!q.trim()) return;
                close();
                router.push(`/search?q=${encodeURIComponent(q.trim())}`);
              }}
              className="flex items-center gap-3 border-b-2 border-ink pb-2"
            >
              <input
                ref={input}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="클럽, 선수 이름, 시즌으로 검색 (예: 아스널 홈, MBAPPE, 98/99)"
                className="min-w-0 flex-1 bg-transparent py-2 text-[20px] font-semibold outline-none placeholder:text-[16px] placeholder:font-normal placeholder:text-muted md:text-[24px]"
                aria-label="검색어"
              />
              <button type="button" onClick={close} className="text-[14px] font-semibold text-muted hover:text-ink">
                닫기
              </button>
            </form>

            {!shown && (
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="mr-1 text-[13px] text-muted">추천 검색어</span>
                {SUGGEST.map((s) => (
                  <button key={s} type="button" onClick={() => setQ(s)} className="rounded-full border border-line px-4 py-1.5 text-[13px] font-semibold hover:border-ink">
                    {s}
                  </button>
                ))}
              </div>
            )}

            {shown && (
              <div className="mt-5 grid gap-8 md:grid-cols-[1fr_1.6fr]">
                <div>
                  <p className="text-[12px] font-bold tracking-wider text-muted uppercase">선수 마킹</p>
                  {shown.players.length === 0 ? (
                    <p className="mt-3 text-[14px] text-muted">맞는 선수가 없어요.</p>
                  ) : (
                    <ul className="mt-3 space-y-1">
                      {shown.players.slice(0, 6).map((p) => (
                        <li key={`${p.club.slug}-${p.player.number}`}>
                          <Link
                            href={`/products/${p.product.slug}?player=${p.player.number}`}
                            onClick={close}
                            className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-paper-deep"
                          >
                            <Crest club={p.club} size={24} />
                            <span className="headline w-8 text-[22px]">{p.player.number}</span>
                            <span className="min-w-0">
                              <span className="block truncate text-[14px] font-semibold">{p.player.printName}</span>
                              <span className="block truncate text-[12px] text-muted">
                                {p.player.name} · {p.club.nameKo}
                              </span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <p className="text-[12px] font-bold tracking-wider text-muted uppercase">유니폼 {shown.products.length}개</p>
                  {shown.products.length === 0 ? (
                    <p className="mt-3 text-[14px] text-muted">맞는 유니폼이 없어요.</p>
                  ) : (
                    <ul className="mt-3 grid grid-cols-3 gap-3">
                      {shown.products.slice(0, 6).map((p) => (
                        <li key={p.slug}>
                          <Link href={`/products/${p.slug}`} onClick={close} className="group block">
                            <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-surface">
                              {p.image && <Image src={p.image.url} alt={p.image.alt} fill sizes="160px" className="object-cover" />}
                            </div>
                            <p className="mt-1.5 truncate text-[12px] font-semibold">
                              {p.club.name} {p.season} {KIT_EN[p.kitType]}
                            </p>
                            <p className="text-[12px] text-muted">{formatPrice(p.salePrice ?? p.price)}</p>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                  {shown.products.length > 6 && (
                    <Link
                      href={`/search?q=${encodeURIComponent(q.trim())}`}
                      onClick={close}
                      className="mt-4 inline-block text-[14px] font-semibold underline underline-offset-4"
                    >
                      검색 결과 전체 보기
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
