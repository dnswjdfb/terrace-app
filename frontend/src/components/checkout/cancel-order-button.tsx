"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { clientApi, type ClientApiError } from "@/lib/api/client";

export function CancelOrderButton({ orderNumber }: { orderNumber: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!confirm("주문을 취소할까요?")) return;
          setError(null);
          start(async () => {
            try {
              await clientApi(`/orders/${orderNumber}/cancel`, { method: "POST" });
              router.replace(`/orders/${orderNumber}`);
              router.refresh();
            } catch (e) {
              setError((e as ClientApiError).message);
            }
          });
        }}
        className="px-5 py-3 text-sm text-muted underline underline-offset-4 hover:text-danger disabled:opacity-50"
      >
        {pending ? "취소 중…" : "주문 취소"}
      </button>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
