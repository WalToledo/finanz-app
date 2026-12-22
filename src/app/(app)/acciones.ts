"use server";

import { revalidatePath } from "next/cache";
import { pool } from "@/lib/db";
import { obtenerUsuario } from "@/lib/sesion";

/** Por si falló el seed del primer login: carga cuentas, categorías y saldos solo si no hay cuentas. */
export async function cargarDatosIniciales() {
  const { id } = await obtenerUsuario();
  await pool.query("select sembrar($1) where not exists (select 1 from cuentas where user_id = $1)", [id]);
  revalidatePath("/");
}
