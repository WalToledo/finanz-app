// Prueba SQL sin tocar datos reales: aplica (opcional) una migración, crea un usuario falso con sembrar() y corre
// las consultas del archivo (`:u` = id del usuario). Todo termina en ROLLBACK.
// Uso: node --env-file=.env.local scripts/probar-sql.mts <migracion.sql | -> <consultas.sql>
import { readFile } from "node:fs/promises";
import pg from "pg";
const [archivo, consultas] = process.argv.slice(2);
const c = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED });
await c.connect();
try {
  await c.query("begin");
  if (archivo !== "-") await c.query(await readFile(archivo, "utf8"));
  const u = (await c.query(`insert into "user" (id, name, email, "emailVerified", "createdAt", "updatedAt")
    values (gen_random_uuid(), 'Prueba', 'prueba-' || gen_random_uuid() || '@test.invalid', true, now(), now()) returning id`)).rows[0].id;
  await c.query("select sembrar($1)", [u]);
  const sql = (await readFile(consultas, "utf8")).replaceAll(":u", `'${u}'`);
  for (const q of sql.split(";\n").map((s) => s.trim()).filter(Boolean)) {
    const r = await c.query(q);
    if (r.rows?.length) { console.log("--", q.slice(0, 80)); console.table(r.rows); }
  }
} catch (e) { console.error("ERROR", (e as Error).message); process.exitCode = 1; }
finally { await c.query("rollback"); await c.end(); }
