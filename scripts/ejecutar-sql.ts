// Ejecuta un archivo .sql contra DIRECT_URL (o DATABASE_URL).
// Uso: npx tsx scripts/ejecutar-sql.ts docs/insertar-menu.sql
import "dotenv/config";
import { readFileSync } from "node:fs";
import { Client } from "pg";

async function main() {
  const archivo = process.argv[2];
  if (!archivo) throw new Error("Indica el archivo .sql");
  const client = new Client({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL });
  await client.connect();
  try {
    const res = await client.query(readFileSync(archivo, "utf8"));
    const resultados = Array.isArray(res) ? res : [res];
    for (const r of resultados) {
      if (r.rows?.length) console.table(r.rows);
      else if (r.command) console.log(`${r.command} ${r.rowCount ?? ""}`.trim());
    }
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
