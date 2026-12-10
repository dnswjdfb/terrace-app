import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard, FormSkeleton } from "@/components/auth/auth-card";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = { title: "회원가입" };

export default function SignupPage() {
  return (
    <AuthCard title="JOIN TERRACE" subtitle="가입하고 나만의 유니폼을 만들어 보세요.">
      <Suspense fallback={<FormSkeleton fields={4} />}>
        <SignupForm />
      </Suspense>
    </AuthCard>
  );
}
