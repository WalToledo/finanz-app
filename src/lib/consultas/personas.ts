import type { NotNull } from "kysely";
import { db } from "@/lib/db";

export async function persona(userId: string, id: string) {
  const [p, saldos, historial] = await Promise.all([
    db.selectFrom("personas").select(["id", "nombre"]).where("user_id", "=", userId).where("id", "=", id).executeTakeFirst(),
    db
      .selectFrom("v_deudas")
      .select(["moneda", "saldo"])
      .$narrowType<{ moneda: NotNull; saldo: NotNull }>()
      .where("user_id", "=", userId)
      .where("persona_id", "=", id)
      .orderBy("moneda")
      .execute(),
    db
      .selectFrom("movimiento_personas as mp")
      .innerJoin("movimientos as m", "m.id", "mp.movimiento_id")
      .leftJoin("categorias as c", "c.id", "m.categoria_id")
      .select(["m.id", "m.fecha", "m.tipo", "m.moneda", "m.detalle", "mp.monto", "c.nombre as categoria", "c.icono", "c.color"])
      .where("mp.user_id", "=", userId)
      .where("mp.persona_id", "=", id)
      .orderBy("m.fecha", "desc")
      .orderBy("m.created_at", "desc")
      .limit(100)
      .execute(),
  ]);
  return p ? { ...p, saldos, historial } : null;
}
