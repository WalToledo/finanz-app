import { sql, type NotNull } from "kysely";
import { db } from "@/lib/db";

export const GRUPOS = {
  gastos: ["gasto", "gasto_compartido", "debo"],
  ingresos: ["ingreso"],
  personas: ["gasto_compartido", "preste", "me_devolvieron", "debo", "le_pague"],
  cuentas: ["transferencia", "ajuste", "saldo_inicial"],
} as const;
export type Grupo = keyof typeof GRUPOS;

/** Movimientos de un mes (YYYY-MM), opcionalmente de una cuenta o un grupo de tipos. Más nuevos primero. */
export async function listarMovimientos(userId: string, mes: string, filtro: { cuenta?: string; grupo?: Grupo }) {
  const desde = `${mes}-01`;
  let q = db
    .selectFrom("movimientos as m")
    .leftJoin("categorias as c", "c.id", "m.categoria_id")
    .leftJoin("cuentas as cu", "cu.id", "m.cuenta_id")
    .leftJoin("cuentas as cd", "cd.id", "m.cuenta_destino_id")
    .select([
      "m.id",
      "m.fecha",
      "m.tipo",
      "m.monto",
      "m.moneda",
      "m.detalle",
      "c.nombre as categoria",
      "c.icono",
      "c.color",
      "cu.nombre as cuenta",
      "cd.nombre as destino",
      sql<string | null>`(select string_agg(p.nombre, ', ' order by p.nombre) from movimiento_personas mp
        join personas p on p.id = mp.persona_id where mp.movimiento_id = m.id)`.as("personas"),
    ])
    .where("m.user_id", "=", userId)
    .where("m.fecha", ">=", desde)
    .where("m.fecha", "<", sql<string>`(${desde}::date + interval '1 month')::date`);
  if (filtro.cuenta) {
    const cuenta = filtro.cuenta;
    q = q.where((eb) => eb.or([eb("m.cuenta_id", "=", cuenta), eb("m.cuenta_destino_id", "=", cuenta)]));
  }
  if (filtro.grupo) q = q.where("m.tipo", "in", [...GRUPOS[filtro.grupo]]);
  return q.orderBy("m.fecha", "desc").orderBy("m.created_at", "desc").execute();
}

export type FilaMovimiento = Awaited<ReturnType<typeof listarMovimientos>>[number];

/** Un movimiento con todo lo que hace falta para editarlo. */
export async function detalleMovimiento(userId: string, id: string) {
  const m = await db
    .selectFrom("movimientos as m")
    .leftJoin("clientes as cl", "cl.id", "m.cliente_id")
    .leftJoin("cobros as co", "co.movimiento_id", "m.id")
    .selectAll("m")
    .select(["cl.nombre as cliente", "co.id as cobro_id"])
    .where("m.user_id", "=", userId)
    .where("m.id", "=", id)
    .executeTakeFirst();
  if (!m) return null;
  const personas = await db
    .selectFrom("movimiento_personas as mp")
    .innerJoin("personas as p", "p.id", "mp.persona_id")
    .select(["p.id", "p.nombre", "mp.monto"])
    .where("mp.movimiento_id", "=", id)
    .where("mp.user_id", "=", userId)
    .orderBy("p.nombre")
    .execute();
  return { ...m, personas };
}

export type DetalleMovimiento = NonNullable<Awaited<ReturnType<typeof detalleMovimiento>>>;

/** Cuentas para el filtro (sin saldo). */
export function cuentasFiltro(userId: string) {
  return db
    .selectFrom("cuentas")
    .select(["id", "nombre", "icono"])
    .where("user_id", "=", userId)
    .orderBy("orden")
    .execute();
}

// v_deudas ya viene neteada por persona y moneda.
export function deudas(userId: string) {
  return db
    .selectFrom("v_deudas")
    .select(["persona_id", "nombre", "moneda", "saldo"])
    .$narrowType<{ persona_id: NotNull; nombre: NotNull; moneda: NotNull; saldo: NotNull }>()
    .where("user_id", "=", userId)
    .where("saldo", "<>", "0")
    .orderBy("nombre")
    .execute();
}
