import { sql } from "kysely";
import { db } from "@/lib/db";
import { aCsv } from "@/lib/csv";
import { hoyAR } from "@/lib/fecha";
import { obtenerUsuario } from "@/lib/sesion";

const COLUMNAS = {
  movimientos: ["fecha", "tipo", "monto", "moneda", "cuenta", "cuenta_destino", "monto_destino", "categoria", "mi_parte", "personas", "cliente", "gasto_fijo", "detalle", "id"],
  cobros: ["fecha", "cliente", "trabajo", "monto", "moneda", "estado", "id"],
} as const;

/** Backup en CSV: /api/exportar?que=movimientos (default) o cobros. */
export async function GET(request: Request) {
  const { id: userId } = await obtenerUsuario();
  const que = new URL(request.url).searchParams.get("que") === "cobros" ? "cobros" : "movimientos";

  const filas =
    que === "movimientos"
      ? await db
          .selectFrom("movimientos as m")
          .leftJoin("cuentas as cu", "cu.id", "m.cuenta_id")
          .leftJoin("cuentas as cd", "cd.id", "m.cuenta_destino_id")
          .leftJoin("categorias as c", "c.id", "m.categoria_id")
          .leftJoin("clientes as cl", "cl.id", "m.cliente_id")
          .leftJoin("gastos_fijos as f", "f.id", "m.gasto_fijo_id")
          .select([
            "m.id", "m.fecha", "m.tipo", "m.monto", "m.moneda", "m.monto_destino", "m.mi_parte", "m.detalle",
            "cu.nombre as cuenta", "cd.nombre as cuenta_destino", "c.nombre as categoria", "cl.nombre as cliente", "f.nombre as gasto_fijo",
            sql<string | null>`(select string_agg(p.nombre || ': ' || mp.monto, '; ' order by p.nombre) from movimiento_personas mp
              join personas p on p.id = mp.persona_id where mp.movimiento_id = m.id)`.as("personas"),
          ])
          .where("m.user_id", "=", userId)
          .orderBy("m.fecha")
          .orderBy("m.created_at")
          .execute()
      : await db
          .selectFrom("cobros as co")
          .innerJoin("clientes as cl", "cl.id", "co.cliente_id")
          .select(["co.id", "co.fecha", "cl.nombre as cliente", "co.trabajo", "co.monto", "co.moneda", "co.estado"])
          .where("co.user_id", "=", userId)
          .orderBy("co.fecha")
          .execute();

  return new Response(aCsv(filas, [...COLUMNAS[que]]), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="finanzas-${que}-${hoyAR()}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
