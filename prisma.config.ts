import "dotenv/config";
import { defineConfig } from "prisma/config";

// El CLI de Prisma (migraciones, seed) usa la conexión DIRECTA de Neon.
// La app en ejecución usa DATABASE_URL (con pooling); ver src/lib/db.ts.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"],
  },
});
