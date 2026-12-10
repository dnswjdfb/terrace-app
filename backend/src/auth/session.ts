import type { Response } from "express";
import { SignJWT, jwtVerify } from "jose";
import { env } from "../config/env";

export const SESSION_COOKIE = "terrace_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7일
const key = new TextEncoder().encode(env.sessionSecret);

type SessionPayload = { userId: string };

export async function setSessionCookie(res: Response, userId: string) {
  const token = await new SignJWT({ userId } satisfies SessionPayload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(key);

  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: "lax",
    maxAge: SESSION_TTL_MS,
    path: "/",
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE, { path: "/" });
}

export async function readSession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify<SessionPayload>(token, key, { algorithms: ["HS256"] });
    return typeof payload.userId === "string" ? payload : null;
  } catch {
    return null;
  }
}
