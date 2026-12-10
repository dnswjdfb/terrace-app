import Image from "next/image";
import type { Club } from "@/lib/api/types";

/** 클럽 엠블럼. 엠블럼 파일이 없으면 팀 컬러 점으로 대신한다 */
export function Crest({ club, size = 16, className }: { club: Pick<Club, "crest" | "brand" | "accent" | "name">; size?: number; className?: string }) {
  if (club.crest) {
    return (
      <Image
        src={club.crest}
        alt=""
        width={size}
        height={size}
        className={`shrink-0 object-contain ${className ?? ""}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className={`shrink-0 rounded-full ring-1 ring-ink/15 ${className ?? ""}`}
      style={{ width: size * 0.75, height: size * 0.75, background: `linear-gradient(135deg, ${club.brand} 50%, ${club.accent} 50%)` }}
      aria-hidden="true"
    />
  );
}
