import { db } from "@/lib/db";

// La moneda de un gasto fijo es la de su cuenta (v_gastos_fijos_mes).
export function fijosDelMes(userId: string) {
  return db
    .selectFrom("v_gastos_fijos_mes")
    .select(["id", "nombre", "monto_aprox", "dia_pago", "estado", "moneda"])
    .where("user_id", "=", userId)
    .orderBy("dia_pago")
    .orderBy("nombre")
    .execute();
}
