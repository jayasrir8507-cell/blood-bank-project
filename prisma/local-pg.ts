import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import path from "path";
import fs from "fs";

async function startLocalPostgres() {
  const dataDir = path.resolve(process.cwd(), "prisma", "pgdata");
  fs.mkdirSync(dataDir, { recursive: true });

  console.log(`Initializing local PostgreSQL (PGlite) at ${dataDir}...`);
  const db = new PGlite(dataDir);
  await db.waitReady;
  await db.exec("SELECT 1;");

  const port = Number(process.env.PG_PORT || 5432);
  const host = process.env.PG_HOST || "127.0.0.1";

  const server = new PGLiteSocketServer({
    db,
    port,
    host,
  });

  await server.start();
  console.log(
    `Local PostgreSQL server listening on postgresql://postgres:postgres@${host}:${port}/postgres?sslmode=disable&connection_limit=1&schema=public`
  );

  const shutdown = async () => {
    console.log("\nShutting down local PostgreSQL server...");
    await server.stop();
    await db.close();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startLocalPostgres().catch((err) => {
  console.error("Local PostgreSQL startup error:", err);
  process.exit(1);
});
