"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { clientApi } from "@/lib/api/client";

export function LogoutButton({ className }: { className?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      className={className}
      onClick={() =>
        start(async () => {
          await clientApi("/auth/logout", { method: "POST" }).catch(() => {});
          router.push("/");
          router.refresh();
        })
      }
    >
      로그아웃
    </button>
  );
}
