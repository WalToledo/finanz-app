// Aplica en orden los .sql de db/migrations que todavía no se aplicaron.
// Uso: npm run db:migrar
import { readdir, readFile } from "node:fs/promises";
import pg from "pg";

const carpeta = new URL("../db/migrations/", import.meta.url);
const cliente = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED });
await cliente.connect();

try {
  await cliente.query(
    "create table if not exists _migraciones (nombre text primary key, aplicada_en timestamptz not null default now())",
  );
  const { rows } = await cliente.query<{ nombre: string }>("select nombre from _migraciones");
  const hechas = new Set(rows.map((r) => r.nombre));
  const pendientes = (await readdir(carpeta)).filter((f) => f.endsWith(".sql") && !hechas.has(f)).sort();

  for (const archivo of pendientes) {
    await cliente.query("begin");
    try {
      await cliente.query(await readFile(new URL(archivo, carpeta), "utf8"));
      await cliente.query("insert into _migraciones (nombre) values ($1)", [archivo]);
      await cliente.query("commit");
      console.log(`✔ ${archivo}`);
    } catch (error) {
      await cliente.query("rollback");
      console.error(`✘ ${archivo}`);
      throw error;
    }
  }
  if (!pendientes.length) console.log("Nada para aplicar: la base está al día.");
} finally {
  await cliente.end();
}
