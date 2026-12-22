import type { NotNull } from "kysely";
import { db } from "@/lib/db";

/** Lo que necesita Cargar: cuentas (con saldo, para el arqueo), categorías, personas, clientes y gastos fijos. */
export async function catalogos(userId: string) {
  const [cuentas, categorias, personas, clientes, fijos] = await Promise.all([
    db
      .selectFrom("v_saldos")
      .select(["cuenta_id as id", "nombre", "moneda", "icono", "saldo"])
      // Las columnas de una vista salen nullable en los tipos generados; en v_saldos nunca son null.
      .$narrowType<{ id: NotNull; nombre: NotNull; moneda: NotNull; saldo: NotNull }>()
      .where("user_id", "=", userId)
      .orderBy("orden")
      .execute(),
    db
      .selectFrom("categorias")
      .select(["id", "nombre", "tipo", "icono", "color"])
      .where("user_id", "=", userId)
      .where("activa", "=", true)
      .orderBy("orden")
      .execute(),
    db
      .selectFrom("personas")
      .select(["id", "nombre"])
      .where("user_id", "=", userId)
      .where("activa", "=", true)
      .orderBy("nombre")
      .execute(),
    db.selectFrom("clientes").select(["id", "nombre"]).where("user_id", "=", userId).orderBy("nombre").execute(),
    db
      .selectFrom("gastos_fijos")
      .select(["id", "nombre", "monto_aprox", "cuenta_id", "categoria_id"])
      .where("user_id", "=", userId)
      .where("activo", "=", true)
      .orderBy("nombre")
      .execute(),
  ]);
  return { cuentas, categorias, personas, clientes, fijos };
}

export type Catalogos = Awaited<ReturnType<typeof catalogos>>;
