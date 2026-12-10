import type { KitSpec } from "@/lib/api/types";
import { readableOn } from "@/lib/club-theme";

const BODY =
  "M74 22 L56 27 L18 48 L31 90 L52 82 L52 184 L148 184 L148 82 L169 90 L182 48 L144 27 L126 22 Q100 44 74 22 Z";
const SLEEVES = "M56 27 L18 48 L31 90 L52 82 Z M144 27 L182 48 L169 90 L148 82 Z";

type Props = {
  /** 페이지 안에서 고유해야 한다 (clipPath id) */
  id: string;
  kit: KitSpec;
  className?: string;
  /** 등판으로 그린다 */
  back?: boolean;
  /** 등판 마킹 */
  print?: { name?: string | null; number?: number | null };
};

/** 클럽 컬러와 패턴으로 유니폼을 그린다 */
export function KitRenderer({ id, kit, className, back, print }: Props) {
  const [pattern, base, second, trim] = kit;
  const clip = `kit-${id}`;

  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <defs>
        <clipPath id={clip}>
          <path d={BODY} />
        </clipPath>
        <linearGradient id={`${clip}-shade`} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.10" />
          <stop offset="0.3" stopColor="#000" stopOpacity="0" />
          <stop offset="0.7" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.10" />
        </linearGradient>
      </defs>

      <g clipPath={`url(#${clip})`}>
        <rect width="200" height="200" fill={base} />
        {pattern === "stripes" &&
          [60, 92, 124, 156].map((x) => <rect key={x} x={x - 8} width="16" height="200" fill={second} />)}
        {pattern === "hoops" &&
          [56, 92, 128, 164].map((y) => <rect key={y} y={y} width="200" height="18" fill={second} />)}
        {pattern === "halves" && <rect x="100" width="100" height="200" fill={second} />}
        {pattern === "sash" && <path d="M40 30 L72 30 L170 190 L138 190 Z" fill={second} />}
        {pattern === "sleeves" && <path d={SLEEVES} fill={second} />}
        {/* 소매 끝단 */}
        <path d="M18 48 L31 90 M182 48 L169 90" stroke={trim} strokeWidth="10" />
        <rect width="200" height="200" fill={`url(#${clip}-shade)`} />
      </g>

      {/* 칼라: 등판은 목선이 얕다 */}
      <path
        d={back ? "M74 22 Q100 30 126 22" : "M74 22 Q100 44 126 22"}
        fill="none"
        stroke={trim}
        strokeWidth="5"
        strokeLinecap="round"
      />

      {back && print?.name && (
        <text
          x="100"
          y="70"
          textAnchor="middle"
          fill={readableOn(base)}
          fontSize={print.name.length > 9 ? 12 : 15}
          fontWeight="800"
          letterSpacing="1.5"
          fontFamily="var(--font-inter-tight), Arial, sans-serif"
        >
          {print.name}
        </text>
      )}
      {back && print?.number != null && (
        <text
          x="100"
          y="146"
          textAnchor="middle"
          fill={readableOn(base)}
          fontSize="64"
          fontWeight="800"
          fontFamily="var(--font-inter-tight), Arial, sans-serif"
        >
          {print.number}
        </text>
      )}
      <path d={BODY} fill="none" stroke="#000" strokeOpacity="0.12" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}
