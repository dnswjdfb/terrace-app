import { Router } from "express";
import * as z from "zod";
import { requireUser } from "../../auth/middleware";
import { prisma } from "../../db/prisma";
import { HttpError, parse } from "../../lib/http";

export const addressRoutes = Router();

export const AddressSchema = z.object({
  label: z.string().trim().max(30).optional().nullable(),
  recipient: z.string().trim().min(1, { error: "받는 분을 입력해 주세요." }).max(50),
  phone: z
    .string()
    .trim()
    .regex(/^0\d{1,2}-?\d{3,4}-?\d{4}$/, { error: "연락처 형식을 확인해 주세요. (예: 010-1234-5678)" }),
  zipCode: z.string().trim().regex(/^\d{5}$/, { error: "우편번호 5자리를 입력해 주세요." }),
  address1: z.string().trim().min(1, { error: "주소를 입력해 주세요." }).max(200),
  address2: z.string().trim().max(200).optional().nullable(),
});

/** GET /api/addresses */
addressRoutes.get("/", async (req, res) => {
  const user = requireUser(req);
  const items = await prisma.address.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });
  res.json({ items });
});

/** POST /api/addresses  첫 배송지이거나 isDefault면 기본 배송지가 된다 */
addressRoutes.post("/", async (req, res) => {
  const user = requireUser(req);
  const data = parse(AddressSchema.extend({ isDefault: z.boolean().optional() }), req.body);
  const count = await prisma.address.count({ where: { userId: user.id } });
  const isDefault = count === 0 || !!data.isDefault;

  const address = await prisma.$transaction(async (tx) => {
    if (isDefault) await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
    return tx.address.create({ data: { ...data, isDefault, userId: user.id } });
  });
  res.status(201).json(address);
});

/** PUT /api/addresses/:id/default  기본 배송지로 지정 */
addressRoutes.put("/:id/default", async (req, res) => {
  const user = requireUser(req);
  const address = await prisma.address.findFirst({ where: { id: req.params.id, userId: user.id } });
  if (!address) throw new HttpError(404, "배송지를 찾을 수 없어요.");
  await prisma.$transaction([
    prisma.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } }),
    prisma.address.update({ where: { id: address.id }, data: { isDefault: true } }),
  ]);
  res.status(204).end();
});

/** DELETE /api/addresses/:id */
addressRoutes.delete("/:id", async (req, res) => {
  const user = requireUser(req);
  await prisma.address.deleteMany({ where: { id: req.params.id, userId: user.id } });
  res.status(204).end();
});
