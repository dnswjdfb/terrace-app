import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { attachUser } from "./auth/middleware";
import { authRoutes } from "./auth/routes";
import { env } from "./config/env";
import { errorHandler, notFound } from "./lib/http";
import { addressRoutes } from "./modules/addresses/routes";
import { adminRoutes } from "./modules/admin/routes";
import { cartRoutes } from "./modules/cart/routes";
import { clubRoutes, leagueRoutes, playerRoutes } from "./modules/clubs/routes";
import { searchRoutes } from "./modules/search/routes";
import { orderRoutes } from "./modules/orders/routes";
import { productRoutes } from "./modules/products/routes";
import { wishlistRoutes } from "./modules/wishlist/routes";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  // 프론트는 보통 Next.js의 /api 프록시로 호출하지만, 직접 호출도 허용한다
  app.use(cors({ origin: env.frontendOrigin, credentials: true }));
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  app.use(attachUser);

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });
  app.use("/api/auth", authRoutes);
  app.use("/api/leagues", leagueRoutes);
  app.use("/api/clubs", clubRoutes);
  app.use("/api/players", playerRoutes);
  app.use("/api/search", searchRoutes);
  app.use("/api/products", productRoutes);
  app.use("/api/cart", cartRoutes);
  app.use("/api/wishlist", wishlistRoutes);
  app.use("/api/addresses", addressRoutes);
  app.use("/api/orders", orderRoutes);
  app.use("/api/admin", adminRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
