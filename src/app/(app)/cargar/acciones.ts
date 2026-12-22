"use server";

import { z } from "zod";
import { pool } from "@/lib/db";
import { aError, refrescar, type Resultado } from "@/lib/acciones";
import { obtenerUsuario } from "@/lib/sesion";
import { esquemaArqueo, esquemaMovimiento } from "@/lib/validaciones";

/** Valida y deja los datos como los espera la base: los tipos de una sola persona viajan como lista de uno. */
function paraLaBase(datos: unknown) {
  const r = esquemaMovimiento.safeParse(datos);
  if (!r.success) return { error: r.error.issues[0]?.message ?? "Revisá los datos." };
  const p = "persona" in r.data ? { ...r.data, persona: undefined, personas: [r.data.persona] } : r.data;
  return { json: JSON.stringify(p) };
}

/** clave: una por carga; si el teléfono reintenta con la misma, la base devuelve el movimiento ya creado. */
export async function registrar(datos: unknown, clave?: string): Promise<Resultado<string>> {
  const p = paraLaBase(datos);
  if (p.error !== undefined) return { ok: false, error: p.error };
  const claveOk = clave && z.uuid().safeParse(clave).success ? clave : null;
  const { id: userId } = await obtenerUsuario();
  try {
    const { rows } = await pool.query<{ id: string }>("select registrar_movimiento($1, $2::jsonb, $3::uuid) as id", [
      userId,
      p.json,
      claveOk,
    ]);
    refrescar();
    return { ok: true, dato: rows[0].id };
  } catch (e) {
    return aError(e);
  }
}

export async function editar(id: string, datos: unknown): Promise<Resultado<string>> {
  const p = paraLaBase(datos);
  if (p.error !== undefined) return { ok: false, error: p.error };
  const { id: userId } = await obtenerUsuario();
  try {
    await pool.query("select editar_movimiento($1, $2, $3::jsonb)", [userId, id, p.json]);
    refrescar();
    return { ok: true, dato: id };
  } catch (e) {
    return aError(e);
  }
}

export async function deshacer(id: string): Promise<Resultado<null>> {
  const { id: userId } = await obtenerUsuario();
  try {
    await pool.query("select borrar_movimiento($1, $2)", [userId, id]);
    refrescar();
    return { ok: true, dato: null };
  } catch (e) {
    return aError(e);
  }
}

/** Devuelve la diferencia (contado − app) como string decimal; "0.00" si coincide y no crea nada. */
export async function hacerArqueo(datos: unknown): Promise<Resultado<string>> {
  const r = esquemaArqueo.safeParse(datos);
  if (!r.success) return { ok: false, error: r.error.issues[0]?.message ?? "Revisá los datos." };
  const { id: userId } = await obtenerUsuario();
  try {
    const { rows } = await pool.query<{ dif: string }>("select arqueo($1, $2, $3) as dif", [
      userId,
      r.data.cuenta_id,
      r.data.contado,
    ]);
    refrescar();
    return { ok: true, dato: rows[0].dif };
  } catch (e) {
    return aError(e);
  }
}
