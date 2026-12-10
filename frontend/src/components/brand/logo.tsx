type Props = { className?: string };

/** 심볼: 계단식 관중석(terrace) 세 단 */
export function LogoMark({ className }: Props) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <rect x="2" y="16" width="20" height="5" />
      <rect x="8" y="9.5" width="14" height="5" />
      <rect x="14" y="3" width="8" height="5" />
    </svg>
  );
}

/** 심볼 + 굵은 기울임 압축체 워드마크 */
export function Logo({ className }: Props) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className ?? ""}`}>
      <LogoMark className="h-5 w-5" />
      <span className="font-display text-[24px] leading-none font-extrabold tracking-[-0.01em] italic">TERRACE</span>
    </span>
  );
}
