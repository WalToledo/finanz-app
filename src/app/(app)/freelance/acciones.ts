"use server";

import { pool } from "@/lib/db";
import { aError, refrescar, type Resultado } from "@/lib/acciones";
import { obtenerUsuario } from "@/lib/sesion";
import { esquemaCobrar, esquemaCobro } from "@/lib/validaciones";

export async function crearCobro(datos: unknown): Promise<Resultado<string>> {
  const r = esquemaCobro.safeParse(datos);
  if (!r.success) return { ok: false, error: r.error.issues[0]?.message ?? "Revisá los datos." };
  const { id: userId } = await obtenerUsuario();
  try {
    const { rows } = await pool.query<{ id: string }>("select nuevo_cobro($1, $2::jsonb) as id", [userId, JSON.stringify(r.data)]);
    refrescar();
    return { ok: true, dato: rows[0].id };
  } catch (e) {
    return aError(e);
  }
}

export async function cobrar(datos: unknown): Promise<Resultado<string>> {
  const r = esquemaCobrar.safeParse(datos);
  if (!r.success) return { ok: false, error: r.error.issues[0]?.message ?? "Revisá los datos." };
  const { id: userId } = await obtenerUsuario();
  try {
    const { rows } = await pool.query<{ id: string }>("select cobrar($1, $2, $3, $4, $5) as id", [
      userId,
      r.data.cobro_id,
      r.data.cuenta_id,
      r.data.fecha,
      r.data.monto ?? null,
    ]);
    refrescar();
    return { ok: true, dato: rows[0].id };
  } catch (e) {
    return aError(e);
  }
}

export async function descobrar(cobroId: string): Promise<Resultado<null>> {
  const { id: userId } = await obtenerUsuario();
  try {
    await pool.query("select descobrar($1, $2)", [userId, cobroId]);
    refrescar();
    return { ok: true, dato: null };
  } catch (e) {
    return aError(e);
  }
}
