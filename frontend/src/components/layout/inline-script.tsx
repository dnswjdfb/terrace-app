"use client";

// 서버 HTML에서는 실행되고, 클라이언트 렌더링에서는 비활성(text/plain)으로 둬서 React 경고를 피한다.
// (node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md)
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
