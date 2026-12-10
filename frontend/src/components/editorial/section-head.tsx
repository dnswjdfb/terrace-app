import Link from "next/link";

/** 섹션 제목: 굵은 압축 대문자 + 오른쪽 "전체 보기" 링크 */
export function SectionHead({ title, sub, href, link }: { title: string; sub?: string; href?: string; link?: string }) {
  return (
    <div className="flex items-end justify-between gap-6">
      <div>
        <h2 className="headline text-[36px] md:text-[48px]">{title}</h2>
        {sub && <p className="mt-2 text-[15px] text-muted">{sub}</p>}
      </div>
      {href && (
        <Link href={href} className="shrink-0 text-[15px] font-semibold underline underline-offset-4 hover:text-muted">
          {link}
        </Link>
      )}
    </div>
  );
}
