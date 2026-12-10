import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Crest } from "@/components/brand/crest";
import { PhotoCredit } from "@/components/editorial/photo-credit";
import { ProductCard } from "@/components/product/product-card";
import { BackendDown } from "@/components/product/product-listing";
import { ApiError, serverApi } from "@/lib/api/server";
import type { ClubDetail, ProductSummary } from "@/lib/api/types";
import { getLeagues } from "@/lib/clubs";

export default function ClubPage({ params }: PageProps<"/clubs/[slug]">) {
  return (
    <Suspense fallback={<ClubSkeleton />}>
      <ClubView params={params} />
    </Suspense>
  );
}

async function ClubView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let club: ClubDetail;
  let products: ProductSummary[];
  try {
    club = await serverApi<ClubDetail>(`/clubs/${encodeURIComponent(slug)}`);
    products = (await serverApi<{ items: ProductSummary[] }>(`/products?club=${encodeURIComponent(club.slug)}`)).items;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    return <BackendDown />;
  }
  const leagues = await getLeagues();
  const league = leagues.find((l) => l.slug === club.leagueInfo.slug);
  const others = league?.clubs.filter((c) => c.slug !== club.slug) ?? [];
  // 이번 시즌과 지난 시즌을 나눠 보여 준다 (레트로는 클럽 페이지에 나오지 않음)
  const current = products.filter((p) => p.season === "26/27");
  const lastSeason = products.filter((p) => p.season === "25/26");

  return (
    <>
      {/* 클럽 배너: 홈 구장, 또는 팀 별명이 된 동물·상징물 */}
      <section className="relative isolate overflow-hidden bg-club text-white">
        {club.photo && (
          <Image src={club.photo.url} alt={club.photo.alt} fill priority sizes="100vw" className="hero-photo -z-10 object-cover" />
        )}
        <div className="hero-shade absolute inset-0 -z-10" />
        <div className="mx-auto flex min-h-[60vh] max-w-[1440px] flex-col justify-end px-4 pt-28 pb-10 md:min-h-[72vh] md:px-8 md:pb-14">
          <nav aria-label="위치" className="hero-rise text-[14px] font-semibold text-white/85">
            <Link href={`/leagues/${club.leagueInfo.slug}`} className="hover:underline">
              {club.leagueInfo.name}
            </Link>
          </nav>
          <div className="hero-rise mt-3 flex items-center gap-4 md:gap-6" style={{ "--d": "90ms" } as React.CSSProperties}>
            {club.crest && <Crest club={club} size={72} className="drop-shadow-lg md:!h-28 md:!w-28" />}
            <h1 className="headline text-[56px] md:text-[128px]">{club.name}</h1>
          </div>
          <div className="hero-rise mt-5 flex flex-col gap-2 md:flex-row md:items-end md:justify-between" style={{ "--d": "180ms" } as React.CSSProperties}>
            <p className="text-[16px] font-medium">
              {club.nameKo} · 26/27 홈 · 어웨이 · 서드 · 지난 시즌 25/26
              {club.symbol && <span className="ml-3 text-white/70">{club.symbol}</span>}
            </p>
            {club.photo && <PhotoCredit photo={club.photo} className="text-white/55 md:text-right" />}
          </div>
          <div className="hero-rise mt-8 flex gap-3" style={{ "--d": "260ms" } as React.CSSProperties}>
            <a href="#kits" className="rounded-full bg-white px-7 py-3 text-[15px] font-semibold text-ink hover:bg-white/85">
              유니폼 보기
            </a>
          </div>
        </div>
        {/* 클럽 색 띠 */}
        <div className="theme-fade flex h-2">
          <span className="flex-1 bg-club" />
          <span className="w-1/3 bg-club-accent" />
        </div>
      </section>

      <section id="kits" className="mx-auto max-w-[1440px] scroll-mt-20 px-4 py-12 md:px-8 md:py-16">
        <h2 className="headline text-[36px] md:text-[48px]">
          26/27 Jerseys <span className="text-muted">({current.length})</span>
        </h2>
        <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-4">
          {current.map((p) => (
            <li key={p.id}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>

        {lastSeason.length > 0 && (
          <div className="mt-16 border-t border-line pt-12">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="headline text-[36px] md:text-[48px]">
                Last Season 25/26 <span className="text-muted">({lastSeason.length})</span>
              </h2>
              <p className="text-[14px] font-semibold text-danger">지난 시즌 유니폼 시즌 오프 할인</p>
            </div>
            <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-4">
              {lastSeason.map((p) => (
                <li key={p.id}>
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {league && others.length > 0 && (
        <section className="bg-paper-deep">
          <div className="mx-auto max-w-[1440px] px-4 py-12 md:px-8">
            <h2 className="headline text-[28px] md:text-[36px]">More from {league.name}</h2>
            <ul className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-10">
              {others.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={`/clubs/${c.slug}`}
                    title={c.nameKo}
                    className="flex aspect-square flex-col items-center justify-center gap-2 rounded-lg bg-chalk p-3 hover:ring-1 hover:ring-ink"
                  >
                    <Crest club={c} size={40} />
                    <span className="w-full truncate text-center text-[11px] font-medium text-muted">{c.nameKo}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}

function ClubSkeleton() {
  return <div aria-hidden="true" className="min-h-[60vh] bg-club md:min-h-[72vh]" />;
}
