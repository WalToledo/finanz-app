"use server";

import { revalidatePath } from "next/cache";
import { pool } from "@/lib/db";
import { obtenerUsuario } from "@/lib/sesion";
import { esquemaArqueo, esquemaMovimiento } from "@/lib/validaciones";

type Resultado<T> = { ok: true; dato: T } | { ok: false; error: string };

/** Los errores de las funciones SQL con errcode P0001 traen un mensaje para el usuario; el resto, genérico. */
function aError(e: unknown): { ok: false; error: string } {
  if (e && typeof e === "object" && "code" in e && e.code === "P0001" && "message" in e) {
    return { ok: false, error: String(e.message) };
  }
  console.error(e);
  return { ok: false, error: "No se pudo guardar. Probá de nuevo." };
}

function refrescar() {
  for (const ruta of ["/", "/movimientos", "/personas", "/freelance"]) revalidatePath(ruta);
}

export async function registrar(datos: unknown): Promise<Resultado<string>> {
  const r = esquemaMovimiento.safeParse(datos);
  if (!r.success) return { ok: false, error: r.error.issues[0]?.message ?? "Revisá los datos." };
  const { id: userId } = await obtenerUsuario();
  // Los tipos de una sola persona viajan como lista de uno, igual que en la base.
  const p = "persona" in r.data ? { ...r.data, persona: undefined, personas: [r.data.persona] } : r.data;
  try {
    const { rows } = await pool.query<{ id: string }>("select registrar_movimiento($1, $2::jsonb) as id", [
      userId,
      JSON.stringify(p),
    ]);
    refrescar();
    return { ok: true, dato: rows[0].id };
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
    const { rows } = await pool.query<{ dif: string }>("select arqueo($1, $2, $3, $4) as dif", [
      userId,
      r.data.cuenta_id,
      r.data.contado,
      r.data.fecha,
    ]);
    refrescar();
    return { ok: true, dato: rows[0].dif };
  } catch (e) {
    return aError(e);
  }
}
