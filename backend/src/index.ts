import { createApp } from "./app";
import { env } from "./config/env";
import { prisma } from "./db/prisma";

const server = createApp().listen(env.port, () => {
  console.log(`TERRACE API: http://localhost:${env.port}/api`);
});

async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
