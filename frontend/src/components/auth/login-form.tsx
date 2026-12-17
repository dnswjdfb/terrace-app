"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { clientApi, type ClientApiError } from "@/lib/api/client";
import { Field, FormMessage, SubmitButton } from "./field";

/** 외부 사이트로의 오픈 리다이렉트 방지: 내부 경로만 허용 */
export function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export function LoginForm() {
  const next = safeNext(useSearchParams().get("next"));
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [message, setMessage] = useState<string>();
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setErrors({});
    setMessage(undefined);
    start(async () => {
      try {
        await clientApi("/auth/login", {
          method: "POST",
          body: { email: form.get("email"), password: form.get("password") },
        });
        // 로그인 전에 기억해 둔 "로그인 화면으로 보내기" 결과를 쓰지 않도록 페이지를 새로 불러온다
        window.location.replace(next);
      } catch (err) {
        const { errors, message } = err as ClientApiError;
        setErrors(errors ?? {});
        if (!errors) setMessage(message);
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <FormMessage message={message} />
      <Field
        label="이메일"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        errors={errors.email}
        required
      />
      <Field
        label="비밀번호"
        name="password"
        type="password"
        autoComplete="current-password"
        errors={errors.password}
        required
      />
      <SubmitButton pending={pending}>로그인</SubmitButton>
      <p className="text-center text-sm text-muted">
        아직 회원이 아니신가요?{" "}
        <Link
          href={next === "/" ? "/signup" : `/signup?next=${encodeURIComponent(next)}`}
          className="font-semibold text-ink underline underline-offset-4"
        >
          회원가입
        </Link>
      </p>
    </form>
  );
}
