"use client";

import { useMemo, useState } from "react";
import type { Player } from "@/lib/api/types";
import { formatPrice } from "@/lib/format";

const POSITIONS = [
  { key: "ALL", label: "전체" },
  { key: "GK", label: "골키퍼" },
  { key: "DF", label: "수비" },
  { key: "MF", label: "미드필더" },
  { key: "FW", label: "공격" },
] as const;

type Props = {
  players: Player[];
  name: string;
  number: string;
  printPrice: { name: number; number: number };
  onChange: (name: string, number: string) => void;
  /** 입력하거나 선수를 고르면 등판 미리보기로 넘긴다 */
  onPreviewBack: () => void;
  error?: string;
};

/** 마킹: 1군 선수를 바로 고르거나, 이름·번호를 직접 적는다 */
export function MarkingPicker({ players, name, number, printPrice, onChange, onPreviewBack, error }: Props) {
  const hasSquad = players.length > 0;
  const [mode, setMode] = useState<"player" | "custom">(hasSquad ? "player" : "custom");
  const [query, setQuery] = useState("");
  const [position, setPosition] = useState<(typeof POSITIONS)[number]["key"]>("ALL");

  const selected = players.find((p) => p.printName === name.trim().toUpperCase() && String(p.number) === number) ?? null;
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return players.filter(
      (p) =>
        (position === "ALL" || p.position === position) &&
        (!q || p.name.toLowerCase().includes(q) || p.printName.toLowerCase().includes(q) || String(p.number) === q),
    );
  }, [players, query, position]);

  const total = (name.trim() ? printPrice.name : 0) + (number ? printPrice.number : 0);

  return (
    <fieldset>
      <legend className="flex w-full items-baseline justify-between text-[13px] font-semibold">
        <span>
          마킹 <span className="font-normal text-muted">(선택 · 이름, 번호 각 {formatPrice(printPrice.name)})</span>
        </span>
        {total > 0 && <span className="font-normal text-muted">+{formatPrice(total)}</span>}
      </legend>

      {hasSquad && (
        <div role="tablist" aria-label="마킹 방식" className="mt-3 grid grid-cols-2 rounded-full bg-surface p-1 text-[13px] font-semibold">
          {(
            [
              ["player", "선수 선택"],
              ["custom", "직접 입력"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={mode === key}
              onClick={() => setMode(key)}
              className={`rounded-full py-2 transition ${mode === key ? "bg-chalk shadow-sm" : "text-muted hover:text-ink"}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {mode === "player" && hasSquad ? (
        <div className="mt-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="선수 이름 또는 번호"
              aria-label="선수 검색"
              className="min-w-0 flex-1 rounded-full border border-line px-4 py-2 text-[13px] outline-none focus:border-ink"
            />
          </div>
          <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto">
            {POSITIONS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setPosition(p.key)}
                aria-pressed={position === p.key}
                className={`shrink-0 rounded-full border px-3 py-1 text-[12px] ${position === p.key ? "border-ink bg-ink text-chalk" : "border-line text-muted hover:border-ink"}`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <ul className="mt-3 grid max-h-[264px] grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3" aria-label="선수 목록">
            {list.map((p) => {
              const active = selected?.number === p.number;
              return (
                <li key={p.number}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(active ? "" : p.printName, active ? "" : String(p.number));
                      onPreviewBack();
                    }}
                    aria-pressed={active}
                    className={`flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition ${
                      active ? "border-ink bg-ink text-chalk" : "border-line hover:border-ink"
                    }`}
                  >
                    <span className="headline w-7 shrink-0 text-center text-[22px] leading-none">{p.number}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-[12px] font-semibold">
                        {p.printName}
                        {p.captain && <span className={`ml-1 text-[10px] ${active ? "text-chalk/70" : "text-muted"}`}>(C)</span>}
                      </span>
                      <span className={`block truncate text-[11px] ${active ? "text-chalk/70" : "text-muted"}`}>{p.name}</span>
                    </span>
                  </button>
                </li>
              );
            })}
            {list.length === 0 && <li className="col-span-full py-6 text-center text-[13px] text-muted">찾는 선수가 없어요. 직접 입력해 보세요.</li>}
          </ul>
          <p className="mt-2 text-[12px] text-muted">26/27 시즌 1군 명단 기준이에요. 고른 뒤 &lsquo;직접 입력&rsquo;에서 고칠 수 있어요.</p>
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-[1fr_88px] gap-2">
          <input
            value={name}
            onChange={(e) => onChange(e.target.value.replace(/[^a-zA-Z .'-]/g, "").slice(0, 12), number)}
            onFocus={onPreviewBack}
            placeholder="이름 (영문 12자)"
            aria-label="마킹 이름"
            className="rounded-md border border-line px-3 py-2.5 text-[13px] uppercase outline-none focus:border-ink"
          />
          <input
            value={number}
            onChange={(e) => {
              const n = e.target.value.replace(/\D/g, "").slice(0, 2);
              onChange(name, n === "0" || n === "00" ? "" : n.replace(/^0/, ""));
            }}
            onFocus={onPreviewBack}
            inputMode="numeric"
            placeholder="번호"
            aria-label="마킹 번호"
            className="rounded-md border border-line px-3 py-2.5 text-[13px] outline-none focus:border-ink"
          />
        </div>
      )}

      {(name.trim() || number) && (
        <div className="mt-3 flex items-center justify-between rounded-lg bg-surface px-3 py-2 text-[13px]">
          <span>
            <span className="text-muted">마킹 </span>
            <span className="font-semibold uppercase">{name.trim() || "이름 없음"}</span>
            <span className="text-muted"> · </span>
            <span className="font-semibold">{number || "번호 없음"}</span>
            {selected && <span className="ml-1.5 text-muted">({selected.name})</span>}
          </span>
          <button type="button" onClick={() => onChange("", "")} className="text-[12px] text-muted underline underline-offset-2 hover:text-ink">
            지우기
          </button>
        </div>
      )}
      {error && <p className="mt-2 text-[12px] text-danger">{error}</p>}
    </fieldset>
  );
}
