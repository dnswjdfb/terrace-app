import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Crest } from "@/components/brand/crest";
import { ProductCard } from "@/components/product/product-card";
import { BackendDown } from "@/components/product/product-listing";
import { serverApi } from "@/lib/api/server";
import type { SearchResult } from "@/lib/api/types";

export const metadata: Metadata = { title: "검색" };

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-12 md:px-8 md:py-16">
      <Suspense fallback={<p className="text-muted">검색 중…</p>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/search">["searchParams"] }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";
  if (!q) {
    return <h1 className="headline text-[48px]">검색어를 입력해 주세요</h1>;
  }
  let r: SearchResult;
  try {
    r = await serverApi<SearchResult>(`/search?q=${encodeURIComponent(q)}`);
  } catch {
    return <BackendDown />;
  }
  return (
    <>
      <p className="text-[14px] text-muted">검색 결과</p>
      <h1 className="headline mt-1 text-[48px] md:text-[64px]">&ldquo;{q}&rdquo;</h1>

      {r.players.length > 0 && (
        <section className="mt-10">
          <h2 className="text-[18px] font-bold">선수 마킹 ({r.players.length})</h2>
          <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {r.players.map((p) => (
              <li key={`${p.club.slug}-${p.player.number}`}>
                <Link
                  href={`/products/${p.product.slug}?player=${p.player.number}`}
                  className="flex items-center gap-3 rounded-lg border border-line px-4 py-3 hover:border-ink"
                >
                  <Crest club={p.club} size={28} />
                  <span className="headline w-9 text-[26px]">{p.player.number}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-semibold">{p.player.printName}</span>
                    <span className="block truncate text-[12px] text-muted">
                      {p.club.nameKo} 홈 유니폼에 마킹
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-12">
        <h2 className="text-[18px] font-bold">유니폼 ({r.products.length})</h2>
        {r.products.length === 0 ? (
          <p className="mt-4 text-[15px] text-muted">맞는 유니폼이 없어요. 클럽 이름(한글·영문)이나 &lsquo;홈&rsquo;, &lsquo;레트로&rsquo; 같은 말로 찾아 보세요.</p>
        ) : (
          <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-4 md:gap-x-4">
            {r.products.map((p) => (
              <li key={p.slug}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
