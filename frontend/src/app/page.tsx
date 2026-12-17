import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Crest } from "@/components/brand/crest";
import { SectionHead } from "@/components/editorial/section-head";
import { KitRenderer } from "@/components/kit/kit-renderer";
import { DailyPicks } from "@/components/home/daily-picks";
import { HeroCarousel, type HeroSlide } from "@/components/home/hero-carousel";
import { ProductCard } from "@/components/product/product-card";
import { RecentlyViewed } from "@/components/product/recent-views";
import { BackendDown } from "@/components/product/product-listing";
import { serverApi } from "@/lib/api/server";
import type { FeaturedPlayer, League, ProductSummary } from "@/lib/api/types";
import { getLeagues } from "@/lib/clubs";
import kitPalettes from "@/lib/kit-palettes.json";
import { formatPrice } from "@/lib/format";

/** 이달의 유니폼: 달(1~12월)마다 한 벌씩 돌아가며 첫 화면에 크게 보여 준다 */
const KIT_OF_THE_MONTH = [
  "arsenal-home-2627",
  "barcelona-home-2627",
  "inter-home-2627",
  "liverpool-home-2627",
  "milan-home-2627",
  "man-city-home-2627",
  "juventus-home-2627",
  "atletico-home-2627",
  "napoli-home-2627",
  "man-utd-home-2627",
  "tottenham-home-2627",
  "real-madrid-home-2627",
];
/** 첫 화면 슬라이드: 이달의 유니폼 다음에 나오는 에디터 추천 (이달의 유니폼과 겹치면 뺀다) */
const EDITOR_PICKS = [
  "arsenal-home-2627",
  "barcelona-home-2627",
  "man-utd-home-2627",
  "inter-home-2627",
  "liverpool-home-2627",
];
/** 오늘의 추천 후보 수 (실제 상품 사진이 있는 유니폼 중 무작위) */
const PICK_POOL = 24;

/** 신상품 줄에 먼저 보여 줄 유니폼 */
const FEATURED = [
  "real-madrid-home-2627",
  "arsenal-home-2627",
  "inter-home-2627",
  "barcelona-home-2627",
  "liverpool-home-2627",
  "juventus-home-2627",
  "napoli-home-2627",
  "milan-home-2627",
];
/** 종류별 바로가기 타일에 쓸 대표 사진 */
const KIT_TILES = [
  { label: "Home", sub: "홈 유니폼", href: "/shop?kit=home", product: "barcelona-home-2627" },
  { label: "Away", sub: "어웨이 유니폼", href: "/shop?kit=away", product: "arsenal-away-2627" },
  { label: "Third", sub: "서드 유니폼", href: "/shop?kit=third", product: "liverpool-third-2627" },
  { label: "Sale", sub: "시즌 할인", href: "/shop?sale=1", product: "juventus-away-2627" },
];
/** "이번 시즌 주목할 유니폼"으로 크게 보여 줄 클럽 */
const SPOTLIGHT = {
  club: "napoli",
  kicker: "Centenary Season",
  title: "Napoli 100",
  text: "창단 100주년을 맞은 나폴리의 26/27 시즌. 첫 스쿠데토 시절의 하늘색을 되살린 홈, 깔끔한 화이트 어웨이, 강렬한 레드 서드까지 세 벌을 한 번에 만나 보세요.",
};

export default function Home() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  let products: ProductSummary[];
  try {
    products = (await serverApi<{ items: ProductSummary[] }>("/products")).items;
  } catch {
    return <BackendDown />;
  }
  const [leagues, featuredPlayers] = await Promise.all([
    getLeagues(),
    serverApi<{ items: FeaturedPlayer[] }>("/players/featured")
      .then((r) => r.items)
      .catch(() => []),
  ]);
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const featured = FEATURED.map((s) => bySlug.get(s)).filter((p): p is ProductSummary => !!p);
  const sale = products.filter((p) => p.salePrice && p.season === "26/27");
  const lastSeason = products.filter((p) => p.season === "25/26");
  // 레트로는 기본 목록에 없어서 따로 받는다
  const retro = await serverApi<{ items: ProductSummary[] }>("/products?retro=1")
    .then((r) => r.items)
    .catch(() => []);
  const spotlight = products.filter((p) => p.club.slug === SPOTLIGHT.club);

  // 위 데이터 요청이 끝난 뒤(요청 시점 렌더링)에 날짜·무작위 값을 쓴다
  const now = new Date();
  const month = now.getMonth();
  const heroSlugs = [KIT_OF_THE_MONTH[month], ...EDITOR_PICKS.filter((s) => s !== KIT_OF_THE_MONTH[month])];
  const slides: HeroSlide[] = [];
  for (const [i, slug] of heroSlugs.entries()) {
    const product = bySlug.get(slug);
    if (!product) continue;
    slides.push({
      product,
      player: featuredPlayers.find((f) => f.product.slug === product.slug)?.player,
      badge: i === 0 ? "Kit of the Month" : "Editor's Pick",
      label: i === 0 ? `${month + 1}월의 유니폼` : "에디터 추천",
      palette: (kitPalettes as Record<string, { main: string; second: string | null }>)[product.slug],
    });
  }
  const kom = slides[0]?.product;
  const pool = shuffle(products.filter((p) => p.image?.url.startsWith("/kits/") && p.slug !== kom?.slug)).slice(0, PICK_POOL);

  return (
    <>
      {slides.length > 0 && <HeroCarousel slides={slides} />}

      {pool.length >= 4 && (
        <Section>
          <DailyPicks pool={pool} />
        </Section>
      )}

      <RecentlyViewed />

      <Section>
        <KitTiles bySlug={bySlug} />
      </Section>

      <Section>
        <SectionHead title="New Season Jerseys" sub="26/27 시즌 새 유니폼" href="/shop" link="전체 보기" />
        <ProductRail products={featured} />
      </Section>

      {featuredPlayers.length > 0 && (
        <Section>
          <SectionHead title="Popular Printing" sub="좋아하는 선수 이름과 번호로 바로 담아 보세요" />
          <PlayerRail items={featuredPlayers} />
        </Section>
      )}

      <Section>
        <SectionHead title="Shop by League" />
        <LeagueTiles leagues={leagues} />
      </Section>

      {lastSeason.length > 0 && (
        <Section>
          <SectionHead title="Last Season" sub="지난 시즌(25/26) 유니폼 시즌 오프 할인" href="/shop?last=1" link={`지난 시즌 전체 ${lastSeason.length}벌`} />
          <ProductRail products={shuffle(lastSeason)} />
        </Section>
      )}

      {retro.length > 0 && (
        <Section>
          <SectionHead title="Retro Classics" sub="1990~2010년대 명작 유니폼을 되살린 레트로 레플리카" href="/shop?retro=1" link={`레트로 전체 ${retro.length}벌`} />
          <ProductRail products={shuffle(retro)} />
        </Section>
      )}

      {spotlight.length > 0 && <Spotlight products={spotlight} />}

      {sale.length > 0 && (
        <Section>
          <SectionHead title="Sale" sub="시즌 할인 중인 유니폼" href="/shop?sale=1" link="할인 전체 보기" />
          <ProductRail products={sale} />
        </Section>
      )}

      <MemberBand />

      <Section>
        <SectionHead title="Shop by Club" sub="엠블럼을 눌러 클럽별 유니폼을 보세요" />
        <ClubWall leagues={leagues} />
      </Section>
    </>
  );
}

/** 요청마다 순서를 섞는다 (오늘의 추천 후보) */
function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function Section({ children }: { children: React.ReactNode }) {
  return <section className="mx-auto max-w-[1440px] px-4 pt-10 md:px-8 md:pt-24">{children}</section>;
}

/** 종류별 바로가기: 홈 / 어웨이 / 서드 / 세일 */
function KitTiles({ bySlug }: { bySlug: Map<string, ProductSummary> }) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
      {KIT_TILES.map((t) => {
        const image = bySlug.get(t.product)?.image;
        return (
          <li key={t.label}>
            <Link href={t.href} className="group relative block aspect-[4/5] overflow-hidden bg-surface">
              {image && (
                <Image
                  src={image.url}
                  alt=""
                  fill
                  sizes="(min-width: 768px) 25vw, 50vw"
                  className="object-cover transition duration-500 group-hover:scale-[1.04]"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-black/0" />
              <div className="absolute inset-x-0 bottom-0 p-4 text-white md:p-5">
                <p className="headline text-[34px] md:text-[44px]">{t.label}</p>
                <p className="mt-1 flex items-center gap-1 text-[13px] font-semibold">
                  {t.sub}
                  <span aria-hidden="true" className="transition group-hover:translate-x-1">
                    →
                  </span>
                </p>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ProductRail({ products }: { products: ProductSummary[] }) {
  return (
    <ul className="no-scrollbar -mx-4 mt-6 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:-mx-8 md:gap-4 md:px-8">
      {products.map((p) => (
        <li key={p.id} className="w-[70vw] shrink-0 snap-start sm:w-[42vw] md:w-[30vw] lg:w-[calc((1440px-4rem-3rem)/4)] lg:max-w-[23vw]">
          <ProductCard product={p} />
        </li>
      ))}
    </ul>
  );
}

/** 인기 선수 마킹: 등판 미리보기 카드 → 누르면 그 선수로 마킹이 채워진 상품 페이지 */
function PlayerRail({ items }: { items: FeaturedPlayer[] }) {
  return (
    <ul className="no-scrollbar -mx-4 mt-6 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:-mx-8 md:gap-4 md:px-8">
      {items.map(({ club, player, product }) => (
        <li key={club.slug} className="w-[56vw] shrink-0 snap-start sm:w-[34vw] md:w-[22vw] lg:w-[calc((1440px-4rem-4rem)/5)] lg:max-w-[18vw]">
          <Link href={`/products/${product.slug}?player=${player.number}`} className="group block">
            <div className="relative aspect-square overflow-hidden rounded-lg" style={{ backgroundColor: `${club.brand}14` }}>
              <KitRenderer
                id={`fp-${club.slug}`}
                kit={product.kit}
                back
                print={{ name: player.printName, number: player.number }}
                className="absolute inset-0 m-auto w-[78%] transition duration-500 group-hover:scale-[1.05]"
              />
              <span className="absolute top-3 left-3 rounded-full bg-chalk p-1.5 shadow-sm">
                <Crest club={club} size={22} />
              </span>
            </div>
            <div className="mt-3 text-[15px] leading-snug">
              <p className="font-semibold">
                {player.printName} <span className="text-muted">#{player.number}</span>
              </p>
              <p className="text-muted">
                {player.name} · {club.nameKo}
              </p>
              <p className="pt-1 text-[14px]">
                {formatPrice(product.price)} <span className="text-muted">+ 마킹</span>
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function LeagueTiles({ leagues }: { leagues: League[] }) {
  return (
    <ul className="mt-6 grid gap-3 md:grid-cols-3 md:gap-4">
      {leagues.map((l) => (
        <li key={l.slug}>
          <Link href={`/leagues/${l.slug}`} className="group relative block overflow-hidden bg-ink text-white">
            <div className="relative aspect-[4/3] md:aspect-[3/4]">
              {l.photo && (
                <Image
                  src={l.photo.url}
                  alt={l.photo.alt}
                  fill
                  sizes="(min-width: 768px) 33vw, 100vw"
                  className="object-cover transition duration-700 group-hover:scale-105"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
            </div>
            <div className="absolute inset-x-0 bottom-0 p-6">
              <p className="headline text-[44px]">{l.name}</p>
              <div className="mt-3 flex -space-x-1.5">
                {l.clubs.slice(0, 8).map((c) => (
                  <span key={c.slug} className="rounded-full bg-white p-1">
                    <Crest club={c} size={20} />
                  </span>
                ))}
              </div>
              <span className="mt-5 inline-block rounded-full bg-white px-5 py-2 text-[14px] font-semibold text-ink">쇼핑하기</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** 이번 시즌 주목할 유니폼: 한 클럽의 홈·어웨이·서드를 나란히 */
function Spotlight({ products }: { products: ProductSummary[] }) {
  const club = products[0].club;
  return (
    <section className="mt-10 md:mt-24" style={{ backgroundColor: `${club.brand}12` }}>
      <div className="mx-auto grid max-w-[1440px] gap-8 px-4 py-14 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:items-center md:gap-12 md:px-8 md:py-20">
        <div>
          <Crest club={club} size={64} />
          <p className="kicker mt-6 text-muted">{SPOTLIGHT.kicker}</p>
          <h2 className="headline mt-2 text-[44px] md:text-[80px]">{SPOTLIGHT.title}</h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink/80">{SPOTLIGHT.text}</p>
          <Link
            href={`/clubs/${club.slug}`}
            className="mt-8 inline-block rounded-full bg-ink px-7 py-3 text-[15px] font-semibold text-chalk hover:opacity-85"
          >
            {club.nameKo} 유니폼 보기
          </Link>
        </div>
        <ul className="grid grid-cols-3 gap-2 md:gap-4">
          {products.map((p) => (
            <li key={p.id}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** 회원 혜택 띠 */
function MemberBand() {
  return (
    <section className="mx-auto max-w-[1440px] px-4 pt-10 md:px-8 md:pt-24">
      <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-ink px-6 py-10 text-chalk md:flex-row md:items-center md:px-12 md:py-12">
        <div>
          <p className="kicker text-chalk/60">Members</p>
          <p className="headline mt-2 text-[32px] md:text-[56px]">첫 주문 10% 할인</p>
          <p className="mt-2 text-[15px] text-chalk/75">
            가입하고 쿠폰 코드 <span className="font-semibold text-chalk">WELCOME10</span> 을 쓰세요. 5만 원 이상 주문 시, 최대 2만 원.
          </p>
        </div>
        <Link href="/signup" className="shrink-0 rounded-full bg-chalk px-7 py-3 text-[15px] font-semibold text-ink hover:bg-chalk/85">
          회원가입
        </Link>
      </div>
    </section>
  );
}

/** 클럽 엠블럼 벽: 눌러서 바로 클럽 페이지로 */
function ClubWall({ leagues }: { leagues: League[] }) {
  return (
    <div className="pb-20 md:pb-28">
      {leagues.map((l) => (
        <div key={l.slug} className="mt-8">
          <p className="text-[15px] font-semibold">{l.name}</p>
          <ul className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-10">
            {l.clubs.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/clubs/${c.slug}`}
                  title={c.nameKo}
                  className="flex aspect-square flex-col items-center justify-center gap-2 rounded-lg bg-paper-deep p-3 transition hover:bg-line"
                >
                  <Crest club={c} size={44} />
                  <span className="w-full truncate text-center text-[11px] font-medium text-muted">{c.nameKo}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function HomeSkeleton() {
  return <div aria-hidden="true" className="min-h-[560px] animate-pulse bg-paper-deep" />;
}
