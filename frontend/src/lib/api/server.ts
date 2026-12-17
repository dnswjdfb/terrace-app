import "server-only";
import { cookies } from "next/headers";
import type { ApiErrorBody, User } from "./types";

// 서버 컴포넌트에서 백엔드를 부를 때 쓴다. 브라우저에서는 client.ts 를 쓴다.
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:4000";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type Options = {
  /** 로그인 쿠키를 함께 보낸다 (요청 시점 렌더링이 됨) */
  auth?: boolean;
  method?: "GET" | "POST";
  body?: unknown;
};

export async function serverApi<T>(path: string, { auth = false, method = "GET", body }: Options = {}): Promise<T> {
  const headers = new Headers();
  if (body !== undefined) headers.set("content-type", "application/json");
  if (auth) {
    const cookie = (await cookies()).toString();
    if (cookie) headers.set("cookie", cookie);
  }
  const res = await fetch(`${BACKEND_URL}/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
    throw new ApiError(res.status, body?.message ?? `API 오류 (${res.status})`);
  }
  return res.json() as Promise<T>;
}

/** 로그인한 사용자. 없거나 백엔드가 응답하지 않으면 null */
export async function getCurrentUser(): Promise<User | null> {
  try {
    return (await serverApi<{ user: User }>("/auth/me", { auth: true })).user;
  } catch {
    return null;
  }
}
