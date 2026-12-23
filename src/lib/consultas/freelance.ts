import { sql } from "kysely";
import { db } from "@/lib/db";

export async function datosFreelance(userId: string) {
  const [cobros, ranking, cuentas, clientes] = await Promise.all([
    db
      .selectFrom("cobros as co")
      .innerJoin("clientes as cl", "cl.id", "co.cliente_id")
      .select(["co.id", "co.fecha", "co.trabajo", "co.nota", "co.monto", "co.moneda", "co.estado", "cl.nombre as cliente"])
      .where("co.user_id", "=", userId)
      // Pendientes todos; cobrados, los últimos (para poder deshacer).
      .where((eb) => eb.or([eb("co.estado", "=", "pendiente"), eb("co.fecha", ">=", sql<string>`current_date - 90`)]))
      .orderBy("co.estado", "desc")
      .orderBy("co.fecha", "desc")
      .execute(),
    // Lo que entró de cada cliente este año, en la moneda en que entró.
    db
      .selectFrom("movimientos as m")
      .innerJoin("clientes as cl", "cl.id", "m.cliente_id")
      .select(["cl.nombre", "m.moneda", sql<string>`sum(m.monto)::numeric(14,2)`.as("total")])
      .where("m.user_id", "=", userId)
      .where("m.tipo", "=", "ingreso")
      .where("m.fecha", ">=", sql<string>`date_trunc('year', current_date)::date`)
      .groupBy(["cl.nombre", "m.moneda"])
      .orderBy("m.moneda")
      .orderBy("total", "desc")
      .execute(),
    db.selectFrom("cuentas").select(["id", "nombre", "moneda", "icono"]).where("user_id", "=", userId).orderBy("orden").execute(),
    db.selectFrom("clientes").select(["id", "nombre"]).where("user_id", "=", userId).orderBy("nombre").execute(),
  ]);
  return { cobros, ranking, cuentas, clientes };
}

export type DatosFreelance = Awaited<ReturnType<typeof datosFreelance>>;
