import "server-only";
import { redirect } from "next/navigation";
import { getCurrentUser } from "./api/server";

/** 로그인 필수 페이지에서 호출: 로그인하지 않았으면 /login 으로 보낸다 */
export async function requireUser(from: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(from)}`);
  return user;
}
