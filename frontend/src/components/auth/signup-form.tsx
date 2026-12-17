"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { clientApi, type ClientApiError } from "@/lib/api/client";
import { Field, FormMessage, SubmitButton } from "./field";
import { safeNext } from "./login-form";

export function SignupForm() {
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
        await clientApi("/auth/signup", { method: "POST", body: Object.fromEntries(form) });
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
      <Field label="이름" name="name" autoComplete="name" placeholder="홍길동" errors={errors.name} required />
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
        autoComplete="new-password"
        hint="8자 이상, 영문·숫자·특수문자 포함"
        errors={errors.password}
        required
      />
      <Field
        label="비밀번호 확인"
        name="passwordConfirm"
        type="password"
        autoComplete="new-password"
        errors={errors.passwordConfirm}
        required
      />
      <SubmitButton pending={pending}>가입하기</SubmitButton>
      <p className="text-center text-sm text-muted">
        이미 계정이 있으신가요?{" "}
        <Link href="/login" className="font-semibold text-ink underline underline-offset-4">
          로그인
        </Link>
      </p>
    </form>
  );
}
