import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PurchasePanel } from "@/components/product/purchase-panel";
import { RecordView } from "@/components/product/recent-views";
import { ApiError, serverApi } from "@/lib/api/server";
import type { ProductDetail, Review } from "@/lib/api/types";
import { formatDate } from "@/lib/format";

const FIT_LABEL: Record<Review["fit"], string> = { SMALL: "작아요", TRUE_TO_SIZE: "정사이즈", LARGE: "커요" };

export default function ProductPage({ params, searchParams }: PageProps<"/products/[slug]">) {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 md:px-8 md:py-10">
      <Suspense fallback={<DetailSkeleton />}>
        <ProductDetailView params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ProductDetailView({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  // ?player=10 : 홈 화면 "인기 선수 마킹"에서 들어오면 그 선수로 마킹을 미리 채운다
  const playerParam = Number(Array.isArray(query.player) ? query.player[0] : query.player);
  const initialPlayer = Number.isInteger(playerParam) ? playerParam : undefined;
  let product: ProductDetail;
  try {
    product = await serverApi<ProductDetail>(`/products/${encodeURIComponent(slug)}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  const reviews = await serverApi<{ items: Review[] }>(`/products/${encodeURIComponent(slug)}/reviews`)
    .then((r) => r.items)
    .catch(() => []);

  return (
    <>
      <nav className="mb-6 text-[14px] text-muted" aria-label="위치">
        <Link href={`/leagues/${product.club.leagueInfo.slug}`} className="hover:text-ink">
          {product.club.leagueInfo.name}
        </Link>
        <span className="mx-2">/</span>
        <Link href={`/clubs/${product.club.slug}`} className="hover:text-ink">
          {product.club.name}
        </Link>
      </nav>

      <RecordView product={product} />
      <PurchasePanel key={initialPlayer ?? "none"} product={product} initialPlayer={initialPlayer} />

      <section className="mt-16 grid gap-10 border-t border-line pt-10 md:grid-cols-2">
        <div>
          <h2 className="headline text-[32px]">상품 정보</h2>
          <div className="mt-4 space-y-2 text-sm leading-relaxed text-muted">
            {product.description.split("\n").map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </div>
        <div>
          <h2 className="headline text-[32px]">리뷰 {reviews.length > 0 && <span className="text-muted">{reviews.length}</span>}</h2>
          {reviews.length === 0 ? (
            <p className="mt-4 text-sm text-muted">아직 리뷰가 없어요. 구매 후 첫 리뷰를 남겨 주세요.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {reviews.map((r) => (
                <li key={r.id} className="py-4 text-sm">
                  <p className="flex items-center gap-2">
                    <span aria-label={`별점 ${r.rating}점`}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                    <span className="border border-line px-1.5 text-[11px]">{FIT_LABEL[r.fit]}</span>
                  </p>
                  <p className="mt-2 leading-relaxed">{r.content}</p>
                  <p className="mt-1 text-[12px] text-muted">
                    {r.author} · {formatDate(r.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}

function DetailSkeleton() {
  return (
    <div className="grid gap-8 md:grid-cols-[1.15fr_1fr] md:gap-12" aria-hidden="true">
      <div className="aspect-square animate-pulse bg-surface md:aspect-[4/5]" />
      <div className="space-y-4">
        <div className="h-4 w-32 animate-pulse bg-surface" />
        <div className="h-8 w-3/4 animate-pulse bg-surface" />
        <div className="h-6 w-28 animate-pulse bg-surface" />
        <div className="h-40 animate-pulse bg-surface" />
      </div>
    </div>
  );
}
