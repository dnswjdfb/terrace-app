"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { KitRenderer } from "@/components/kit/kit-renderer";
import { ClientApiError, clientApi } from "@/lib/api/client";
import type { Edition, ProductDetail, Size } from "@/lib/api/types";
import { EDITION_LABEL, formatPrice, KIT_EN, kitLabel } from "@/lib/format";
import { Price } from "./price";
import { Crest } from "@/components/brand/crest";
import { MarkingPicker } from "./marking-picker";

const SIZES: Size[] = ["S", "M", "L", "XL", "XXL"];

export function PurchasePanel({ product: p, initialPlayer }: { product: ProductDetail; initialPlayer?: number }) {
  const preset = initialPlayer != null ? p.players.find((pl) => pl.number === initialPlayer) : undefined;
  const router = useRouter();
  const [edition, setEdition] = useState<Edition>("REPLICA");
  const [size, setSize] = useState<Size | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [printName, setPrintName] = useState(preset?.printName ?? "");
  const [printNumber, setPrintNumber] = useState(preset ? String(preset.number) : "");
  const [view, setView] = useState<"front" | "back">(preset ? "back" : "front");
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [pending, start] = useTransition();
  const photo = p.images[0];

  const variants = p.variants.filter((v) => v.edition === edition);
  const variant = variants.find((v) => v.size === size) ?? null;
  const unitPrice = variant?.price ?? variants[0]?.price ?? p.salePrice ?? p.price;
  const numberValue = printNumber === "" ? null : Number(printNumber);
  const printTotal = (printName.trim() ? p.printPrice.name : 0) + (numberValue != null ? p.printPrice.number : 0);
  const total = (unitPrice + printTotal) * quantity;
  const authenticExtra = (p.variants.find((v) => v.edition === "AUTHENTIC")?.price ?? 0) - (p.variants.find((v) => v.edition === "REPLICA")?.price ?? 0);

  /** 바로 구매: 장바구니에 담지 않고 이 상품만 결제 화면으로 */
  function buyNow() {
    if (!variant) {
      setMessage({ type: "error", text: "사이즈를 선택해 주세요." });
      return;
    }
    const name = printName.trim().toUpperCase();
    if (name && !/^[A-Z .'-]{1,12}$/.test(name)) {
      setMessage({ type: "error", text: "마킹 이름은 영문 12자 이내로 입력해 주세요." });
      return;
    }
    if (numberValue != null && !(Number.isInteger(numberValue) && numberValue >= 1 && numberValue <= 99)) {
      setMessage({ type: "error", text: "등번호는 1~99예요." });
      return;
    }
    const q = new URLSearchParams({ buy: variant.id, qty: String(quantity) });
    if (name) q.set("name", name);
    if (numberValue != null) q.set("number", String(numberValue));
    setMessage(null);
    start(() => router.push(`/checkout?${q}`));
  }

  function addToCart() {
    if (!variant) {
      setMessage({ type: "error", text: "사이즈를 선택해 주세요." });
      return;
    }
    setMessage(null);
    setErrors({});
    start(async () => {
      try {
        await clientApi("/cart/items", {
          method: "POST",
          body: { variantId: variant.id, quantity, printName: printName.trim() || null, printNumber: numberValue },
        });
        setMessage({ type: "ok", text: "장바구니에 담았어요." });
        router.refresh(); // 헤더의 장바구니 개수 갱신
      } catch (e) {
        if (e instanceof ClientApiError && e.status === 401) {
          router.push(`/login?next=${encodeURIComponent(`/products/${p.slug}`)}`);
          return;
        }
        const err = e as ClientApiError;
        setErrors(err.errors ?? {});
        setMessage({ type: "error", text: err.message });
      }
    });
  }

  const marking = { name: printName.trim().toUpperCase() || null, number: numberValue };

  return (
    <div className="grid gap-8 md:grid-cols-[1.15fr_1fr] md:gap-12">
      {/* 유니폼 미리보기: 등판에는 마킹이 실시간으로 보인다 */}
      <div>
        <div className="relative aspect-[4/5] overflow-hidden bg-surface">
          {view === "front" && photo ? (
            <Image src={photo.url} alt={photo.alt} fill priority sizes="(min-width: 768px) 55vw, 100vw" className="object-cover" />
          ) : (
            <KitRenderer
              id={`detail-${view}`}
              kit={p.kit}
              back={view === "back"}
              print={marking}
              className="absolute inset-0 m-auto w-[80%]"
            />
          )}
        </div>
        <div className="mt-3 flex gap-2 text-[13px]">
          {(["front", "back"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              aria-pressed={view === v}
              className={`rounded-full border px-3.5 py-1.5 ${view === v ? "border-ink bg-ink text-chalk" : "border-line text-muted hover:border-ink"}`}
            >
              {v === "front" ? (photo ? "상품 사진" : "앞면") : "등판 마킹 미리보기"}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-7">
        <div>
          <p className="flex items-center gap-2 text-[15px] font-semibold">
            <Crest club={p.club} size={22} />
            {p.club.name}
          </p>
          <h1 className="headline mt-3 text-[30px] md:text-[52px]">
            {p.club.name} {p.season} {KIT_EN[p.kitType]} Jersey
          </h1>
          <p className="mt-2 text-[15px] text-muted">
            {p.club.nameKo} {p.season} {kitLabel(p.kitType)} 유니폼
          </p>
          <Price price={p.price} salePrice={p.salePrice} className="mt-3 text-lg" />
          {p.rating.count > 0 && (
            <p className="mt-2 text-[13px] text-muted">
              ★ {p.rating.average.toFixed(1)} · 리뷰 {p.rating.count}개
            </p>
          )}
        </div>

        {/* 레트로 유니폼은 레플리카만 있어서 버전 고르기를 숨긴다 */}
        {p.variants.some((v) => v.edition === "AUTHENTIC") && (
        <fieldset>
          <legend className="mb-2 text-[13px] font-semibold">버전</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["REPLICA", "AUTHENTIC"] as const).map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => {
                  setEdition(e);
                  setSize(null);
                }}
                aria-pressed={edition === e}
                className={`rounded-md border px-4 py-3 text-left text-[14px] ${edition === e ? "border-ink ring-1 ring-ink" : "border-line hover:border-ink"}`}
              >
                <span className="block font-semibold">{EDITION_LABEL[e]}</span>
                <span className="text-muted">
                  {e === "REPLICA" ? "여유 있는 팬 핏" : `선수용 슬림 핏 · +${formatPrice(authenticExtra)}`}
                </span>
              </button>
            ))}
          </div>
        </fieldset>
        )}

        <fieldset>
          <legend className="mb-2 text-[13px] font-semibold">사이즈</legend>
          <div className="grid grid-cols-5 gap-2">
            {SIZES.map((s) => {
              const v = variants.find((x) => x.size === s);
              const soldOut = !v || v.stock === 0;
              return (
                <button
                  key={s}
                  type="button"
                  disabled={soldOut}
                  onClick={() => {
                    setSize(s);
                    setQuantity(1);
                  }}
                  aria-pressed={size === s}
                  className={`relative rounded-md border py-3 text-[14px] ${
                    soldOut
                      ? "cursor-not-allowed border-line text-muted/60 line-through"
                      : size === s
                        ? "border-ink font-semibold ring-1 ring-ink"
                        : "border-line hover:border-ink"
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
          {variant && variant.stock <= 5 && (
            <p className="mt-2 text-[12px] text-danger">품절 임박: {variant.stock}개 남았어요</p>
          )}
        </fieldset>

        <MarkingPicker
          players={p.players}
          name={printName}
          number={printNumber}
          printPrice={p.printPrice}
          onChange={(n, num) => {
            setPrintName(n);
            setPrintNumber(num);
          }}
          onPreviewBack={() => setView("back")}
          error={errors.printName || errors.printNumber ? [...(errors.printName ?? []), ...(errors.printNumber ?? [])].join(" ") : undefined}
        />

        <div className="flex items-center justify-between border-t border-line pt-5">
          <div className="flex items-center border border-line">
            <button
              type="button"
              aria-label="수량 줄이기"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="h-10 w-10 text-lg hover:bg-surface"
            >
              −
            </button>
            <span className="w-10 text-center text-[13px] font-semibold" aria-live="polite">
              {quantity}
            </span>
            <button
              type="button"
              aria-label="수량 늘리기"
              onClick={() => setQuantity((q) => Math.min(variant?.stock ?? 10, 10, q + 1))}
              className="h-10 w-10 text-lg hover:bg-surface"
            >
              +
            </button>
          </div>
          <p className="text-right">
            <span className="block text-[12px] text-muted">총 상품 금액</span>
            <span className="text-xl font-bold">{formatPrice(total)}</span>
          </p>
        </div>

        {/* 휴대폰: 화면 아래에 고정된 구매 바 / 넓은 화면: 제자리 */}
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-chalk px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgb(0_0_0/0.15)] md:static md:border-0 md:p-0 md:shadow-none">
          {message && (
            <p role="status" className={`mb-2 text-[13px] md:mb-3 ${message.type === "ok" ? "text-pitch" : "text-danger"}`}>
              {message.text}{" "}
              {message.type === "ok" && (
                <Link href="/cart" className="font-semibold text-ink underline underline-offset-4">
                  장바구니 보기
                </Link>
              )}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={addToCart}
              disabled={pending}
              className="w-full rounded-full border border-ink bg-chalk py-[13px] text-[15px] font-semibold text-ink transition hover:bg-surface disabled:opacity-50 md:py-[17px] md:text-[16px]"
            >
              장바구니 담기
            </button>
            <button
              type="button"
              onClick={buyNow}
              disabled={pending}
              className="theme-fade w-full rounded-full bg-club py-[14px] text-[15px] font-semibold text-club-fg transition hover:opacity-85 disabled:opacity-50 md:py-[18px] md:text-[16px]"
            >
              {pending ? "처리 중…" : "바로 구매"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
