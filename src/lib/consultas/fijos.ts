import { db } from "@/lib/db";

// shortcut: los gastos fijos no tienen moneda en la base, se muestran en pesos; sumar columna si aparece uno en dólares.
export function fijosDelMes(userId: string) {
  return db
    .selectFrom("v_gastos_fijos_mes")
    .select(["id", "nombre", "monto_aprox", "dia_pago", "estado"])
    .where("user_id", "=", userId)
    .orderBy("dia_pago")
    .orderBy("nombre")
    .execute();
}
