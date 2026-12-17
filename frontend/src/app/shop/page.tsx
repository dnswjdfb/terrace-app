import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  BackendDown,
  buildHref,
  ListingSkeleton,
  one,
  ProductListing,
  readListingState,
} from "@/components/product/product-listing";
import { serverApi } from "@/lib/api/server";
import type { ProductSummary } from "@/lib/api/types";
import { getLeagues } from "@/lib/clubs";

export const metadata: Metadata = { title: "전체 상품" };

export default function ShopPage({ searchParams }: PageProps<"/shop">) {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 md:px-8 md:py-14">
      <Suspense fallback={<ListingSkeleton />}>
        <Shop searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Shop({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const leagues = await getLeagues();
  const league = leagues.find((l) => l.slug === one(raw.league));
  const sale = one(raw.sale) === "1" ? "1" : undefined;
  const retro = one(raw.retro) === "1" ? "1" : undefined;
  const last = one(raw.last) === "1" ? "1" : undefined;
  const state = readListingState(raw);

  const query = new URLSearchParams();
  if (league) query.set("league", league.slug);
  if (state.kit) query.set("kit", state.kit);
  if (state.sort) query.set("sort", state.sort);
  if (sale) query.set("sale", sale);
  if (retro) query.set("retro", retro);
  if (last) query.set("last", last);

  let products: ProductSummary[];
  try {
    products = (await serverApi<{ items: ProductSummary[] }>(`/products?${query}`)).items;
  } catch {
    return <BackendDown />;
  }

  const base = { league: league?.slug, kit: state.kit, sort: state.sort, sale, retro, last };
  const href = (patch: Record<string, string | undefined>) => buildHref("/shop", base, patch);

  return (
    <>
      <h1 className="headline text-[34px] md:text-[72px]">
        {last ? "Last Season" : retro ? "Retro Classics" : sale ? "Sale" : league ? league.name : "All Jerseys"} <span className="text-muted">({products.length})</span>
      </h1>
      <nav aria-label="리그" className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
        {[{ slug: undefined, name: "전체 리그" }, ...leagues].map((l) => {
          const on = league?.slug === l.slug;
          return (
            <Link
              key={l.name}
              href={href({ league: l.slug })}
              scroll={false}
              aria-current={on ? "page" : undefined}
              className={`shrink-0 rounded-full border px-5 py-2 text-[14px] font-semibold ${on ? "border-ink bg-ink text-white" : "border-line hover:border-ink"}`}
            >
              {l.name}
            </Link>
          );
        })}
        <Link
          href={href({ sale: sale ? undefined : "1" })}
          scroll={false}
          className={`shrink-0 rounded-full border px-5 py-2 text-[14px] font-semibold ${sale ? "border-danger bg-danger text-white" : "border-line text-danger hover:border-danger"}`}
        >
          Sale만
        </Link>
        <Link
          href={href({ retro: retro ? undefined : "1", last: undefined })}
          scroll={false}
          className={`shrink-0 rounded-full border px-5 py-2 text-[14px] font-semibold ${retro ? "border-ink bg-ink text-white" : "border-line hover:border-ink"}`}
        >
          레트로 (1990~2010)
        </Link>
        <Link
          href={href({ last: last ? undefined : "1", retro: undefined })}
          scroll={false}
          className={`shrink-0 rounded-full border px-5 py-2 text-[14px] font-semibold ${last ? "border-ink bg-ink text-white" : "border-line hover:border-ink"}`}
        >
          지난 시즌 (25/26)
        </Link>
      </nav>
      <div className="mt-6 border-t border-line pt-6">
        <ProductListing products={products} state={state} hrefFor={href} />
      </div>
    </>
  );
}
