import { Router } from "express";
import * as z from "zod";
import { prisma } from "../db/prisma";
import { Prisma } from "../generated/prisma/client";
import { HttpError, parse } from "../lib/http";
import { publicFields, requireUser } from "./middleware";
import { DUMMY_HASH, hashPassword, verifyPassword } from "./password";
import { clearSessionCookie, setSessionCookie } from "./session";

const SignupSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, { error: "이름은 2자 이상 입력해 주세요." })
      .max(20, { error: "이름은 20자 이하로 입력해 주세요." }),
    email: z.email({ error: "올바른 이메일 주소를 입력해 주세요." }).trim().toLowerCase(),
    password: z
      .string()
      .min(8, { error: "8자 이상" })
      .max(72, { error: "72자 이하" })
      .regex(/[a-zA-Z]/, { error: "영문 1자 이상" })
      .regex(/[0-9]/, { error: "숫자 1자 이상" })
      .regex(/[^a-zA-Z0-9]/, { error: "특수문자 1자 이상" }),
    passwordConfirm: z.string(),
  })
  .refine((v) => v.password === v.passwordConfirm, {
    error: "비밀번호가 일치하지 않아요.",
    path: ["passwordConfirm"],
  });

const LoginSchema = z.object({
  email: z.email({ error: "올바른 이메일 주소를 입력해 주세요." }).trim().toLowerCase(),
  password: z.string().min(1, { error: "비밀번호를 입력해 주세요." }),
});

export const authRoutes = Router();

authRoutes.post("/signup", async (req, res) => {
  const { name, email, password } = parse(SignupSchema, req.body);
  try {
    const user = await prisma.user.create({
      data: { name, email, passwordHash: await hashPassword(password) },
      select: publicFields,
    });
    await setSessionCookie(res, user.id);
    res.status(201).json({ user });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      throw new HttpError(409, "입력값을 확인해 주세요.", { email: ["이미 가입된 이메일입니다."] });
    }
    throw e;
  }
});

authRoutes.post("/login", async (req, res) => {
  const { email, password } = parse(LoginSchema, req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  // 계정이 없어도 같은 시간이 걸리게 하고, 같은 메시지를 돌려준다
  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, "이메일 또는 비밀번호가 올바르지 않아요.");

  await setSessionCookie(res, user.id);
  const { id, name, phone, role, createdAt } = user;
  res.json({ user: { id, email: user.email, name, phone, role, createdAt } });
});

authRoutes.post("/logout", (_req, res) => {
  clearSessionCookie(res);
  res.status(204).end();
});

authRoutes.get("/me", (req, res) => {
  res.json({ user: requireUser(req) });
});
