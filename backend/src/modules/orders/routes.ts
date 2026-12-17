import { Router } from "express";
import * as z from "zod";
import { requireUser } from "../../auth/middleware";
import { prisma } from "../../db/prisma";
import { HttpError, parse } from "../../lib/http";
import { AddressSchema } from "../addresses/routes";
import { ItemSchema } from "../cart/routes";
import { getCart, quoteItems } from "../cart/service";
import { calcCouponDiscount, cancelOrder, createOrderFromCart, payOrder } from "./service";
import { shippingFee } from "../../config/pricing";

export const orderRoutes = Router();

/** 바로 구매할 항목. 없으면 장바구니 전체를 주문한다 */
const DirectItems = z.array(ItemSchema).min(1).max(10).optional();

const CreateSchema = AddressSchema.omit({ label: true }).extend({
  memo: z.string().trim().max(200).optional().nullable(),
  couponCode: z.string().trim().max(30).optional().nullable(),
  items: DirectItems,
});

const PaySchema = z.object({
  amount: z.int().min(0),
  method: z.enum(["CARD", "TRANSFER", "KAKAOPAY", "NAVERPAY"]).default("CARD"),
});

const orderInclude = { items: true, payment: true, coupon: { select: { code: true, name: true } } } as const;

/** POST /api/orders/coupon-preview  쿠폰을 적용했을 때 금액 미리보기 */
orderRoutes.post("/coupon-preview", async (req, res) => {
  const user = requireUser(req);
  const { code, items } = parse(z.object({ code: z.string().trim().min(1).max(30), items: DirectItems }), req.body);
  const cart = items ? await quoteItems(items) : await getCart(user.id);
  const { coupon, discount } = await prisma.$transaction((tx) =>
    calcCouponDiscount(tx, user.id, code, cart.summary.itemsTotal),
  );
  const fee = shippingFee(cart.summary.itemsTotal - discount);
  res.json({
    coupon: { code: coupon.code, name: coupon.name },
    itemsTotal: cart.summary.itemsTotal,
    discount,
    shippingFee: fee,
    total: cart.summary.itemsTotal - discount + fee,
  });
});

/** POST /api/orders/quote  바로 구매: 장바구니에 담지 않은 항목의 금액 계산 (결제 화면용) */
orderRoutes.post("/quote", async (req, res) => {
  requireUser(req);
  const { items } = parse(z.object({ items: z.array(ItemSchema).min(1).max(10) }), req.body);
  res.json(await quoteItems(items));
});

/** POST /api/orders  주문 생성 (결제 전). items가 있으면 바로 구매, 없으면 장바구니 전체 */
orderRoutes.post("/", async (req, res) => {
  const user = requireUser(req);
  const { couponCode, items, ...shipping } = parse(CreateSchema, req.body);
  const order = await createOrderFromCart(user.id, shipping, couponCode, items);
  res.status(201).json({ orderNumber: order.orderNumber, totalAmount: order.totalAmount });
});

/** POST /api/orders/:orderNumber/pay  결제 승인 (가상 결제) */
orderRoutes.post("/:orderNumber/pay", async (req, res) => {
  const user = requireUser(req);
  const { amount, method } = parse(PaySchema, req.body);
  const order = await payOrder(user.id, req.params.orderNumber, amount, method);
  res.json({ orderNumber: order.orderNumber, status: order.status });
});

/** POST /api/orders/:orderNumber/cancel */
orderRoutes.post("/:orderNumber/cancel", async (req, res) => {
  const user = requireUser(req);
  const order = await cancelOrder(user.id, req.params.orderNumber);
  res.json({ orderNumber: order.orderNumber, status: order.status });
});

/** GET /api/orders  내 주문 목록 */
orderRoutes.get("/", async (req, res) => {
  const user = requireUser(req);
  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: orderInclude,
  });
  res.json({ items: orders });
});

/** GET /api/orders/:orderNumber */
orderRoutes.get("/:orderNumber", async (req, res) => {
  const user = requireUser(req);
  const order = await prisma.order.findFirst({
    where: { orderNumber: req.params.orderNumber, userId: user.id },
    include: orderInclude,
  });
  if (!order) throw new HttpError(404, "주문을 찾을 수 없어요.");
  res.json(order);
});
