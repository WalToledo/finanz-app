import { sql } from "kysely";
import { db } from "@/lib/db";

const mesActual = sql<string>`date_trunc('month', current_date)::date`;

/** Todo lo que muestra Inicio. Cada consulta filtra por el usuario de la sesión. */
export async function datosInicio(userId: string) {
  const [cuentas, totales, mes, categorias, meta, teDeben, porCobrar, fijos, ultimos] = await Promise.all([
    db
      .selectFrom("v_saldos")
      .select(["cuenta_id", "nombre", "moneda", "icono", "saldo"])
      .where("user_id", "=", userId)
      .orderBy("orden")
      .execute(),

    db
      .selectFrom("v_saldos")
      .select(["moneda", sql<string>`sum(saldo)::numeric(14,2)`.as("total")])
      .where("user_id", "=", userId)
      .groupBy("moneda")
      .orderBy("moneda")
      .execute(),

    db
      .selectFrom("v_resumen_mensual")
      .select(["moneda", "ingresos", "gastos"])
      .where("user_id", "=", userId)
      .where("mes", "=", mesActual)
      .orderBy("moneda")
      .execute(),

    // shortcut: el ranking es solo en pesos (mezclar monedas no tiene sentido sin cotización); sumar USD si aparece gasto en dólares.
    db
      .selectFrom("v_gastos_por_categoria")
      .select([
        "categoria_id",
        "nombre",
        "icono",
        "color",
        "total",
        sql<number>`round(100 * total / max(total) over ())::int`.as("pct"),
      ])
      .where("user_id", "=", userId)
      .where("mes", "=", mesActual)
      .where("moneda", "=", "ARS")
      .orderBy("total", "desc")
      .limit(3)
      .execute(),

    db
      .selectFrom("v_meta")
      .select(["objetivo", "ahorrado", "progreso", "moneda", "fecha_limite", "necesario_mensual", "en_ritmo"])
      .where("user_id", "=", userId)
      .executeTakeFirst(),

    db
      .selectFrom("v_deudas")
      .select(["moneda", sql<string>`sum(saldo)::numeric(14,2)`.as("total")])
      .where("user_id", "=", userId)
      .where("saldo", ">", "0")
      .groupBy("moneda")
      .orderBy("moneda")
      .execute(),

    db
      .selectFrom("cobros")
      .select(["moneda", sql<string>`sum(monto)::numeric(14,2)`.as("total")])
      .where("user_id", "=", userId)
      .where("estado", "=", "pendiente")
      .groupBy("moneda")
      .orderBy("moneda")
      .execute(),

    db
      .selectFrom("v_gastos_fijos_mes")
      .select(sql<number>`count(*)::int`.as("pendientes"))
      .where("user_id", "=", userId)
      .where("estado", "<>", "pagado")
      .executeTakeFirstOrThrow(),

    db
      .selectFrom("movimientos as m")
      .leftJoin("categorias as c", "c.id", "m.categoria_id")
      .leftJoin("cuentas as cu", "cu.id", "m.cuenta_id")
      .select([
        "m.id",
        "m.fecha",
        "m.tipo",
        "m.monto",
        "m.mi_parte",
        "m.moneda",
        "m.detalle",
        "c.nombre as categoria",
        "c.icono",
        "c.color",
        "cu.nombre as cuenta",
      ])
      .where("m.user_id", "=", userId)
      .orderBy("m.fecha", "desc")
      .orderBy("m.created_at", "desc")
      .limit(5)
      .execute(),
  ]);

  return { cuentas, totales, mes, categorias, meta, teDeben, porCobrar, fijosPendientes: fijos.pendientes, ultimos };
}

export type DatosInicio = Awaited<ReturnType<typeof datosInicio>>;
