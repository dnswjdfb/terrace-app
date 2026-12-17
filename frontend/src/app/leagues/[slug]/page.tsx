import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Crest } from "@/components/brand/crest";
import { PhotoCredit } from "@/components/editorial/photo-credit";
import {
  BackendDown,
  buildHref,
  ListingSkeleton,
  ProductListing,
  readListingState,
} from "@/components/product/product-listing";
import { ApiError, serverApi } from "@/lib/api/server";
import type { League, ProductSummary } from "@/lib/api/types";

export default function LeaguePage({ params, searchParams }: PageProps<"/leagues/[slug]">) {
  return (
    <Suspense fallback={<LeagueSkeleton />}>
      <LeagueView params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function LeagueView({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const state = readListingState(await searchParams);

  let league: League;
  let products: ProductSummary[];
  try {
    league = await serverApi<League>(`/leagues/${encodeURIComponent(slug)}`);
    const query = new URLSearchParams({ league: league.slug });
    if (state.kit) query.set("kit", state.kit);
    if (state.sort) query.set("sort", state.sort);
    products = (await serverApi<{ items: ProductSummary[] }>(`/products?${query}`)).items;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    return <BackendDown />;
  }

  const href = (patch: Record<string, string | undefined>) =>
    buildHref(`/leagues/${league.slug}`, { kit: state.kit, sort: state.sort }, patch);

  return (
    <>
      <section className="relative isolate overflow-hidden bg-ink text-white">
        {league.photo && (
          <Image src={league.photo.url} alt={league.photo.alt} fill priority sizes="100vw" className="-z-10 object-cover" />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
        <div className="mx-auto flex min-h-[48vh] max-w-[1440px] flex-col justify-end px-4 pt-24 pb-10 md:min-h-[56vh] md:px-8">
          <p className="text-[15px] font-semibold">{league.nameKo} · 26/27</p>
          <h1 className="headline mt-2 text-[44px] md:text-[120px]">{league.name}</h1>
          {league.photo && <PhotoCredit photo={league.photo} className="mt-6 text-white/55" />}
        </div>
      </section>

      {/* 클럽 엠블럼 줄 */}
      <section className="border-b border-line">
        <ul className="no-scrollbar mx-auto flex max-w-[1440px] gap-1 overflow-x-auto px-4 py-4 md:px-8">
          {league.clubs.map((c) => (
            <li key={c.slug} className="shrink-0">
              <Link
                href={`/clubs/${c.slug}`}
                className="flex w-[84px] flex-col items-center gap-2 rounded-lg px-1 py-2 hover:bg-paper-deep"
              >
                <Crest club={c} size={40} />
                <span className="w-full truncate text-center text-[11px] font-medium text-muted">{c.nameKo}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 py-10 md:px-8 md:py-14">
        <h2 className="headline mb-6 text-[28px] md:text-[48px]">
          {league.name} Jerseys <span className="text-muted">({products.length})</span>
        </h2>
        <ProductListing products={products} state={state} hrefFor={href} />
      </section>
    </>
  );
}

function LeagueSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="h-[48vh] animate-pulse bg-paper-deep md:h-[56vh]" />
      <div className="mx-auto max-w-[1440px] px-4 py-10 md:px-8">
        <ListingSkeleton />
      </div>
    </div>
  );
}
