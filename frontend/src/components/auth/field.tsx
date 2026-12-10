import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
  errors?: string[];
  hint?: string;
};

export function Field({ label, name, errors, hint, ...input }: Props) {
  const errorId = `${name}-error`;
  const hasError = !!errors?.length;
  return (
    <div className="space-y-1.5">
      <label htmlFor={name} className="block text-sm font-semibold">
        {label}
      </label>
      <input
        id={name}
        name={name}
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : undefined}
        className={`w-full border bg-white px-4 py-3 text-sm outline-none transition focus:border-ink focus:ring-1 focus:ring-ink ${
          hasError ? "border-danger" : "border-line"
        }`}
        {...input}
      />
      {hasError ? (
        <p id={errorId} className="text-xs text-danger">
          {errors.length > 1 ? `${errors.join(", ")} 포함해야 해요.` : errors[0]}
        </p>
      ) : (
        hint && <p className="text-xs text-muted">{hint}</p>
      )}
    </div>
  );
}

export function SubmitButton({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="theme-fade w-full rounded-full bg-club py-4 font-semibold text-club-fg transition hover:opacity-90 disabled:opacity-50"
    >
      {pending ? "처리 중…" : children}
    </button>
  );
}

export function FormMessage({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="bg-danger/10 px-4 py-3 text-sm text-danger">
      {message}
    </p>
  );
}
