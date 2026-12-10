import type { Metadata } from "next";
import { Suspense } from "react";
import { serverApi } from "@/lib/api/server";
import type { ClubDetail, Photo } from "@/lib/api/types";
import { getLeagues } from "@/lib/clubs";

export const metadata: Metadata = { title: "사진 출처" };

const PRODUCT_BASE = {
  title: "Ringflash Tshirt Blank Template",
  author: "THOR",
  license: "CC BY 2.0",
  source: "https://commons.wikimedia.org/wiki/File:Ringflash_Tshirt_Blank_Template_(3214240974).jpg",
};

export default function CreditsPage() {
  return (
    <div className="mx-auto max-w-[1000px] px-5 py-14 md:px-6 md:py-20">
      <h1 className="headline text-[56px] md:text-[80px]">Photo Credits</h1>
      <div className="mt-6 space-y-3 text-[15px] leading-relaxed text-ink/80">
        <p>
          배너 사진은 모두 Wikimedia Commons의 자유 라이선스(CC0, 퍼블릭 도메인, CC BY, CC BY-SA) 사진입니다. 클럽
          배너는 각 클럽의 홈 구장 사진입니다.
        </p>
        <p>
          클럽 엠블럼과 직접 넣은 실제 상품 사진은 각 권리자의 것이며, 이 사이트는 배포하지 않는 로컬 개인 실행에서만
          표시합니다 (저장소에는 포함하지 않음). 실제 사진이 없는 상품은 아래 흰 티셔츠 사진에 색과 무늬를 입힌 합성
          사진을 씁니다.
        </p>
      </div>

      <section className="mt-10 border-t border-ink/80 pt-4">
        <h2 className="headline text-[28px]">Product photos</h2>
        <p className="mt-2 text-[13px]">
          &ldquo;{PRODUCT_BASE.title}&rdquo; by {PRODUCT_BASE.author}, {PRODUCT_BASE.license},{" "}
          <a href={PRODUCT_BASE.source} target="_blank" rel="noreferrer" className="underline underline-offset-2">
            원본
          </a>
          . 색·무늬를 입히고 잘라서 사용.
        </p>
      </section>

      <Suspense fallback={<div className="mt-10 h-96 animate-pulse bg-surface" />}>
        <BannerCredits />
      </Suspense>
    </div>
  );
}

async function BannerCredits() {
  const leagues = await getLeagues();
  const clubs = await Promise.all(
    leagues.flatMap((l) => l.clubs).map((c) => serverApi<ClubDetail>(`/clubs/${c.slug}`).catch(() => null)),
  );
  const rows: { label: string; photo: Photo }[] = [
    ...leagues.filter((l) => l.photo).map((l) => ({ label: l.name, photo: l.photo! })),
    ...clubs.filter((c): c is ClubDetail => !!c?.photo).map((c) => ({ label: `${c.nameKo} — ${c.symbol ?? ""}`, photo: c.photo! })),
  ];
  return (
    <section className="mt-10 border-t border-ink/80 pt-4">
      <h2 className="headline text-[28px]">Banner photos</h2>
      <table className="mt-4 w-full text-left text-[12px]">
        <thead className="kicker text-muted">
          <tr className="border-b border-line">
            <th className="py-2 pr-4 font-normal">사용처</th>
            <th className="py-2 pr-4 font-normal">작가 · 파일</th>
            <th className="py-2 font-normal">라이선스</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => (
            <tr key={r.photo.url}>
              <td className="py-2 pr-4 align-top">{r.label}</td>
              <td className="py-2 pr-4 align-top break-all">
                <a href={r.photo.source} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                  {r.photo.credit}
                </a>
              </td>
              <td className="py-2 align-top whitespace-nowrap">{r.photo.license}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
