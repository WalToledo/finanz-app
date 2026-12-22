import { sql } from "kysely";
import { db } from "@/lib/db";

/** Resumen de un mes (YYYY-MM): totales contra el mes anterior, por categoría, por fuente y 12 meses. */
export async function datosResumen(userId: string, mes: string) {
  const desde = `${mes}-01`;
  const [totales, categorias, fuentes, ahorroUsd, evolucion] = await Promise.all([
    db
      .selectFrom("v_resumen_comparado")
      .select(["moneda", "ingresos", "gastos", "resultado", "tasa_ahorro", "gastos_ant", "ingresos_ant", "var_gastos", "var_ingresos"])
      .where("user_id", "=", userId)
      .where("mes", "=", desde)
      .orderBy("moneda")
      .execute(),
    db
      .selectFrom("v_gastos_por_categoria")
      .select(["categoria_id", "nombre", "icono", "color", "moneda", "total"])
      .where("user_id", "=", userId)
      .where("mes", "=", desde)
      .orderBy("moneda")
      .orderBy("total", "desc")
      .execute(),
    db
      .selectFrom("v_ingresos_por_fuente")
      .select(["categoria_id", "nombre", "icono", "color", "moneda", "total"])
      .where("user_id", "=", userId)
      .where("mes", "=", desde)
      .orderBy("moneda")
      .orderBy("total", "desc")
      .execute(),
    db
      .selectFrom("v_ahorro_usd_mensual")
      .select("ahorro")
      .where("user_id", "=", userId)
      .where("mes", "=", desde)
      .executeTakeFirst(),
    sql<{ mes: string; gastos_ars: string; ingresos_ars: string; ahorro_usd: string }>`
      select * from evolucion_mensual(${userId}, ${desde}::date)`
      .execute(db)
      .then((r) => r.rows),
  ]);
  return { totales, categorias, fuentes, ahorroUsd: ahorroUsd?.ahorro ?? null, evolucion };
}

export type DatosResumen = Awaited<ReturnType<typeof datosResumen>>;

/** Meta activa con proyección y la serie para el gráfico. */
export async function datosMeta(userId: string) {
  const [meta, serie] = await Promise.all([
    db.selectFrom("v_meta").selectAll().where("user_id", "=", userId).executeTakeFirst(),
    sql<{ mes: string; actual: string | null; plan: string | null; ritmo: string | null }>`
      select * from serie_meta(${userId})`
      .execute(db)
      .then((r) => r.rows),
  ]);
  return { meta, serie };
}
