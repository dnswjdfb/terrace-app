import type { Metadata } from "next";
import Link from "next/link";
import { PenaltyGame } from "@/components/home/penalty-game";

export const metadata: Metadata = { title: "PK Challenge" };

/** 숨은 페이지: 바닥글의 작은 공을 눌러야 들어올 수 있는 승부차기 게임 */
export default function PkPage() {
  return (
    <section className="hero-pitch relative isolate overflow-hidden text-white">
      <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-4 pt-14 pb-16 md:px-8 lg:grid-cols-[1fr_minmax(0,600px)] lg:gap-16 lg:py-20">
        <div>
          <p className="hero-rise text-[14px] font-semibold tracking-wide text-[#3ddc84]">숨은 공을 찾았어요!</p>
          <h1 className="hero-rise headline mt-3 text-[64px] sm:text-[96px] xl:text-[120px]" style={{ "--d": "90ms" } as React.CSSProperties}>
            PK
            <br />
            Challenge
          </h1>
          <p className="hero-rise mt-4 max-w-md text-[16px] leading-relaxed text-white/80" style={{ "--d": "180ms" } as React.CSSProperties}>
            다섯 번의 승부차기. 공을 잡고 골대 쪽으로 끌었다 놓으면 슛이에요. 4골 이상 넣으면 작은 선물이 있어요.
          </p>
          <div className="hero-rise mt-8 flex flex-wrap gap-3" style={{ "--d": "260ms" } as React.CSSProperties}>
            <Link href="/" className="rounded-full border border-white/70 px-7 py-3 text-[15px] font-semibold hover:bg-white/10">
              쇼핑으로 돌아가기
            </Link>
          </div>
        </div>
        <div className="hero-rise" style={{ "--d": "200ms" } as React.CSSProperties}>
          <PenaltyGame />
        </div>
      </div>
    </section>
  );
}
