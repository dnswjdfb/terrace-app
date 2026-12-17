import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Barlow, Barlow_Condensed, IBM_Plex_Sans_KR } from "next/font/google";
import { ClubThemeSync } from "@/components/layout/club-theme-sync";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { BottomTabBar } from "@/components/layout/mobile-tabs";
import { InlineScript } from "@/components/layout/inline-script";
import { THEME_SCRIPT } from "@/lib/club-theme";
import { clubThemeCss, getLeagues } from "@/lib/clubs";
import "./globals.css";

// 본문: Barlow, 제목: Barlow Condensed (스포츠 유니폼 번호·광고에 흔한 압축 고딕), 한글: IBM Plex Sans KR
const barlow = Barlow({ variable: "--font-barlow", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  style: ["normal", "italic"],
});
const plexKr = IBM_Plex_Sans_KR({ variable: "--font-plex-kr", subsets: ["latin"], weight: ["400", "500", "600", "700"], preload: false });

export const metadata: Metadata = {
  title: { default: "TERRACE — Football Kits", template: "%s | TERRACE" },
  description: "프리미어리그·세리에 A·라리가 60개 클럽의 26/27 시즌 유니폼. (포트폴리오 프로젝트)",
  icons: { icon: "/brand/logo-mark.svg" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const leagues = await getLeagues();
  const clubs = leagues.flatMap((l) => l.clubs);
  return (
    <html
      lang="ko"
      className={`${barlow.variable} ${barlowCondensed.variable} ${plexKr.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <style dangerouslySetInnerHTML={{ __html: clubThemeCss(clubs) }} />
        {/* 첫 화면을 그리기 전에 클럽 테마를 적용해서 깜빡임을 막는다 */}
        <InlineScript html={THEME_SCRIPT} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <Suspense>
          <ClubThemeSync />
        </Suspense>
        <Header leagues={leagues} />
        <main className="flex-1">{children}</main>
        <Footer leagues={leagues} />
        <Suspense>
          <BottomTabBar />
        </Suspense>
      </body>
    </html>
  );
}
