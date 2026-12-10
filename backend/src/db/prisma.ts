import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { env } from "../config/env";
import { PrismaClient } from "../generated/prisma/client";

// MySQL 8의 기본 인증(caching_sha2_password)을 로컬 비TLS 연결에서 쓰려면
// 공개키 조회를 허용해야 한다.
function poolConfig(url: string) {
  const u = new URL(url);
  return {
    host: u.hostname,
    port: Number(u.port || 3306),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: u.pathname.slice(1),
    connectionLimit: 10,
    allowPublicKeyRetrieval: true,
  };
}

export const prisma = new PrismaClient({
  adapter: new PrismaMariaDb(poolConfig(env.databaseUrl)),
});
