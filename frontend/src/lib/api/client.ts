import type { ApiErrorBody } from "./types";

// 브라우저에서 백엔드를 부를 때 쓴다. /api/* 는 next.config.ts 의 rewrites 로 백엔드에 전달되고,
// 같은 주소(localhost:3000)라서 로그인 쿠키가 그대로 오간다.

export class ClientApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors?: Record<string, string[] | undefined>,
  ) {
    super(message);
  }
}

export async function clientApi<T = unknown>(
  path: string,
  { method = "GET", body }: { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown } = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ClientApiError(0, "서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.");
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = data as ApiErrorBody | null;
    const message =
      res.status >= 500 && !err?.message ? "서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요." : err?.message;
    throw new ClientApiError(res.status, message ?? "요청을 처리하지 못했어요.", err?.errors);
  }
  return data as T;
}
