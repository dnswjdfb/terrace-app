import { Router } from "express";
import { requireUser } from "../../auth/middleware";
import { prisma } from "../../db/prisma";
import { HttpError } from "../../lib/http";
import { productSummaryDto } from "../products/dto";

export const wishlistRoutes = Router();

/** GET /api/wishlist */
wishlistRoutes.get("/", async (req, res) => {
  const user = requireUser(req);
  const rows = await prisma.wishlistItem.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { product: { include: { club: true, images: { orderBy: { sortOrder: "asc" }, take: 1 } } } },
  });
  res.json({ items: rows.map((r) => productSummaryDto(r.product)) });
});

/** PUT /api/wishlist/:productId  찜하기 (여러 번 호출해도 결과 같음) */
wishlistRoutes.put("/:productId", async (req, res) => {
  const user = requireUser(req);
  const product = await prisma.product.findUnique({ where: { id: req.params.productId } });
  if (!product) throw new HttpError(404, "상품을 찾을 수 없어요.");
  await prisma.wishlistItem.upsert({
    where: { userId_productId: { userId: user.id, productId: product.id } },
    create: { userId: user.id, productId: product.id },
    update: {},
  });
  res.status(204).end();
});

/** DELETE /api/wishlist/:productId */
wishlistRoutes.delete("/:productId", async (req, res) => {
  const user = requireUser(req);
  await prisma.wishlistItem.deleteMany({ where: { userId: user.id, productId: req.params.productId } });
  res.status(204).end();
});
