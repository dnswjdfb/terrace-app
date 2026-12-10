import type { NextFunction, Request, Response } from "express";
import { prisma } from "../db/prisma";
import type { User } from "../generated/prisma/client";
import { HttpError } from "../lib/http";
import { readSession, SESSION_COOKIE } from "./session";

export type PublicUser = Pick<User, "id" | "email" | "name" | "phone" | "role" | "createdAt">;

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: PublicUser;
    }
  }
}

const publicFields = { id: true, email: true, name: true, phone: true, role: true, createdAt: true } as const;

/** 쿠키가 있으면 req.user 를 채운다. 없어도 통과 */
export async function attachUser(req: Request, _res: Response, next: NextFunction) {
  const session = await readSession(req.cookies?.[SESSION_COOKIE]);
  if (session) {
    req.user = (await prisma.user.findUnique({ where: { id: session.userId }, select: publicFields })) ?? undefined;
  }
  next();
}

/** 로그인 필수 */
export function requireUser(req: Request): PublicUser {
  if (!req.user) throw new HttpError(401, "로그인이 필요해요.");
  return req.user;
}

/** 관리자 전용 라우트에 거는 미들웨어 */
export function adminOnly(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) throw new HttpError(401, "로그인이 필요해요.");
  if (req.user.role !== "ADMIN") throw new HttpError(403, "관리자만 사용할 수 있어요.");
  next();
}

export { publicFields };
