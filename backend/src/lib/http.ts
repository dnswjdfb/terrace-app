import type { ErrorRequestHandler, RequestHandler } from "express";
import * as z from "zod";
import { Prisma } from "../generated/prisma/client";

/** API 에러. 응답은 항상 { message, errors? } 모양이다 */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors?: Record<string, string[] | undefined>,
  ) {
    super(message);
  }
}

/** 요청 값을 zod 스키마로 검사한다. 실패하면 400과 필드별 에러를 돌려준다 */
export function parse<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new HttpError(400, "입력값을 확인해 주세요.", z.flattenError(result.error).fieldErrors);
  }
  return result.data;
}

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ message: "요청한 API가 없어요." });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message, errors: err.errors });
    return;
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
    res.status(404).json({ message: "대상을 찾을 수 없어요." });
    return;
  }
  if (err?.type === "entity.parse.failed") {
    res.status(400).json({ message: "JSON 형식이 올바르지 않아요." });
    return;
  }
  console.error(err);
  res.status(500).json({ message: "서버 오류가 발생했어요. 잠시 후 다시 시도해 주세요." });
};
