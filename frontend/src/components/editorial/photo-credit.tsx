import type { Photo } from "@/lib/api/types";

/** 사진 출처 표기 (CC 라이선스 조건). 원본 페이지로 연결한다 */
export function PhotoCredit({ photo, className }: { photo: Photo; className?: string }) {
  return (
    <p className={`text-[10px] leading-snug ${className ?? ""}`}>
      Photo:{" "}
      <a href={photo.source} target="_blank" rel="noreferrer" className="underline underline-offset-2">
        {photo.credit}
      </a>{" "}
      · {photo.license} · Wikimedia Commons
    </p>
  );
}
