import { Router } from "express";
import * as z from "zod";
import { adminOnly } from "../../auth/middleware";
import { prisma } from "../../db/prisma";
import { parse } from "../../lib/http";

// 관리자 API. role 이 ADMIN 인 계정만 쓸 수 있다.
export const adminRoutes = Router();
adminRoutes.use(adminOnly);

/** GET /api/admin/orders?status=PAID */
adminRoutes.get("/orders", async (req, res) => {
  const status = z
    .enum(["PENDING", "PAID", "PREPARING", "SHIPPING", "DELIVERED", "CANCELED"])
    .optional()
    .safeParse(req.query.status);
  const orders = await prisma.order.findMany({
    where: status.success && status.data ? { status: status.data } : {},
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { items: true, user: { select: { email: true, name: true } } },
  });
  res.json({ items: orders });
});

/** PATCH /api/admin/orders/:orderNumber  배송 상태 변경 */
adminRoutes.patch("/orders/:orderNumber", async (req, res) => {
  const { status } = parse(z.object({ status: z.enum(["PREPARING", "SHIPPING", "DELIVERED"]) }), req.body);
  const order = await prisma.order.update({ where: { orderNumber: req.params.orderNumber }, data: { status } });
  res.json({ orderNumber: order.orderNumber, status: order.status });
});

/** PATCH /api/admin/variants/:id  재고·추가금 수정 */
adminRoutes.patch("/variants/:id", async (req, res) => {
  const data = parse(
    z.object({ stock: z.int().min(0).optional(), priceDelta: z.int().min(0).optional() }),
    req.body,
  );
  const variant = await prisma.productVariant.update({ where: { id: req.params.id }, data });
  res.json(variant);
});

/** PATCH /api/admin/products/:slug  가격·할인가·판매 상태 수정 */
adminRoutes.patch("/products/:slug", async (req, res) => {
  const data = parse(
    z.object({
      price: z.int().min(0).optional(),
      salePrice: z.int().min(0).nullable().optional(),
      status: z.enum(["ACTIVE", "HIDDEN"]).optional(),
    }),
    req.body,
  );
  const product = await prisma.product.update({ where: { slug: req.params.slug }, data });
  res.json({ slug: product.slug, price: product.price, salePrice: product.salePrice, status: product.status });
});
