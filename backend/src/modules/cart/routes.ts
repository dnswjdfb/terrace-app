import { Router } from "express";
import * as z from "zod";
import { requireUser } from "../../auth/middleware";
import { MAX_QUANTITY } from "../../config/pricing";
import { prisma } from "../../db/prisma";
import { HttpError, parse } from "../../lib/http";
import { getCart } from "./service";

export const cartRoutes = Router();

/** 마킹 규칙: 영문 대문자·공백 12자 이내, 번호 1~99 */
const PrintName = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z .'-]{1,12}$/, { error: "영문 12자 이내로 입력해 주세요." });
const PrintNumber = z.int({ error: "등번호는 숫자로 입력해 주세요." }).min(1).max(99, { error: "등번호는 1~99예요." });

/** 장바구니 담기·바로 구매에서 같이 쓰는 항목 입력 */
export const ItemSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.int().min(1).max(MAX_QUANTITY).default(1),
  printName: PrintName.optional().nullable().or(z.literal("").transform(() => null)),
  printNumber: PrintNumber.optional().nullable(),
});

const UpdateSchema = z.object({ quantity: z.int().min(1).max(MAX_QUANTITY) });

/** GET /api/cart */
cartRoutes.get("/", async (req, res) => {
  res.json(await getCart(requireUser(req).id));
});

/** POST /api/cart/items  같은 옵션·같은 마킹이면 수량만 더한다 */
cartRoutes.post("/items", async (req, res) => {
  const user = requireUser(req);
  const { variantId, quantity, printName = null, printNumber = null } = parse(ItemSchema, req.body);

  const variant = await prisma.productVariant.findUnique({ where: { id: variantId }, include: { product: true } });
  if (!variant || variant.product.status !== "ACTIVE") throw new HttpError(404, "상품을 찾을 수 없어요.");

  const existing = await prisma.cartItem.findFirst({
    where: { userId: user.id, variantId, printName, printNumber },
  });
  const nextQty = (existing?.quantity ?? 0) + quantity;
  if (nextQty > MAX_QUANTITY) throw new HttpError(400, `한 상품은 최대 ${MAX_QUANTITY}개까지 담을 수 있어요.`);
  if (nextQty > variant.stock) throw new HttpError(409, `재고가 부족해요. (남은 수량 ${variant.stock}개)`);

  if (existing) {
    await prisma.cartItem.update({ where: { id: existing.id }, data: { quantity: nextQty } });
  } else {
    await prisma.cartItem.create({ data: { userId: user.id, variantId, quantity, printName, printNumber } });
  }
  res.status(201).json(await getCart(user.id));
});

/** PATCH /api/cart/items/:id  수량 변경 */
cartRoutes.patch("/items/:id", async (req, res) => {
  const user = requireUser(req);
  const { quantity } = parse(UpdateSchema, req.body);
  const item = await prisma.cartItem.findFirst({
    where: { id: req.params.id, userId: user.id },
    include: { variant: true },
  });
  if (!item) throw new HttpError(404, "장바구니 항목을 찾을 수 없어요.");
  if (quantity > item.variant.stock) throw new HttpError(409, `재고가 부족해요. (남은 수량 ${item.variant.stock}개)`);

  await prisma.cartItem.update({ where: { id: item.id }, data: { quantity } });
  res.json(await getCart(user.id));
});

/** DELETE /api/cart/items/:id */
cartRoutes.delete("/items/:id", async (req, res) => {
  const user = requireUser(req);
  await prisma.cartItem.deleteMany({ where: { id: req.params.id, userId: user.id } });
  res.json(await getCart(user.id));
});

/** DELETE /api/cart  전체 비우기 */
cartRoutes.delete("/", async (req, res) => {
  const user = requireUser(req);
  await prisma.cartItem.deleteMany({ where: { userId: user.id } });
  res.json(await getCart(user.id));
});
