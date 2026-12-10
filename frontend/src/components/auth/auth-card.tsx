import { LogoMark } from "@/components/brand/logo";

export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-md px-5 py-16">
      <div className="mb-8 text-center">
        <LogoMark className="mx-auto mb-5 h-7 w-7 text-ink" />
        <h1 className="headline text-[44px] md:text-[56px]">{title}</h1>
        <p className="mt-2 text-sm text-muted">{subtitle}</p>
      </div>
      <div className="border border-line bg-white p-6 sm:p-8">{children}</div>
    </div>
  );
}

export function FormSkeleton({ fields }: { fields: number }) {
  return (
    <div className="space-y-5" aria-hidden="true">
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="h-[74px] animate-pulse bg-surface" />
      ))}
      <div className="h-12 animate-pulse bg-line" />
    </div>
  );
}
