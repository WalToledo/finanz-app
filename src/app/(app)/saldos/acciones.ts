"use server";

import { z } from "zod";
import { db, pool } from "@/lib/db";
import { aError, refrescar, type Resultado } from "@/lib/acciones";
import { GeminiSaturado, leerSaldo, MAX_IMAGEN, vozDisponible } from "@/lib/gemini";
import { obtenerUsuario } from "@/lib/sesion";
import { esquemaArqueo } from "@/lib/validaciones";

const TIPOS_IMAGEN = /^image\/(jpeg|png|webp|heic|heif)$/;
const esquemaItems = z.array(esquemaArqueo).min(1, "No cambiaste ningún saldo.").max(20);

/** Todos los arqueos en una sola transacción: o se ajustan todas las cuentas o ninguna. Devuelve la diferencia de cada una. */
export async function actualizarSaldos(items: unknown): Promise<Resultado<{ cuenta_id: string; dif: string }[]>> {
  const r = esquemaItems.safeParse(items);
  if (!r.success) return { ok: false, error: r.error.issues[0]?.message ?? "Revisá los saldos." };
  if (new Set(r.data.map((i) => i.cuenta_id)).size !== r.data.length) return { ok: false, error: "Hay una cuenta repetida." };
  const { id: userId } = await obtenerUsuario();
  const c = await pool.connect();
  try {
    await c.query("begin");
    const difs: { cuenta_id: string; dif: string }[] = [];
    for (const i of r.data) {
      const { rows } = await c.query<{ dif: string }>("select arqueo($1, $2, $3) as dif", [userId, i.cuenta_id, i.contado]);
      difs.push({ cuenta_id: i.cuenta_id, dif: rows[0].dif });
    }
    await c.query("commit");
    refrescar();
    return { ok: true, dato: difs };
  } catch (e) {
    await c.query("rollback").catch(() => {});
    return aError(e);
  } finally {
    c.release();
  }
}

/** Captura ("imagen") → qué cuenta y cuánto. Nunca guarda: el cliente solo completa el campo. */
export async function leerSaldoDeCaptura(form: FormData): Promise<Resultado<{ cuenta_id: string; saldo: number }>> {
  if (!vozDisponible()) return { ok: false, error: "La lectura de capturas no está configurada." };
  const { id: userId } = await obtenerUsuario();
  const imagen = form.get("imagen");
  if (!(imagen instanceof File) || imagen.size === 0) return { ok: false, error: "No llegó la imagen." };
  if (imagen.size > MAX_IMAGEN) return { ok: false, error: "La imagen es muy pesada." };
  if (!TIPOS_IMAGEN.test(imagen.type)) return { ok: false, error: "No reconozco ese formato de imagen." };
  try {
    const cuentas = await db
      .selectFrom("v_saldos")
      .select(["cuenta_id", "nombre"])
      .where("user_id", "=", userId)
      .execute()
      .then((f) => f.flatMap((c) => (c.cuenta_id && c.nombre ? [{ id: c.cuenta_id, nombre: c.nombre }] : [])));
    const l = await leerSaldo({ datos: Buffer.from(await imagen.arrayBuffer()), tipo: imagen.type }, cuentas.map((c) => c.nombre));
    const cuenta = cuentas.find((c) => c.nombre.toLowerCase() === l.cuenta?.trim().toLowerCase());
    if (l.saldo === null || l.saldo < 0) return { ok: false, error: "No encontré un saldo en la captura." };
    if (!cuenta) return { ok: false, error: "Vi el saldo pero no sé de qué cuenta es. Cargalo a mano." };
    return { ok: true, dato: { cuenta_id: cuenta.id, saldo: l.saldo } };
  } catch (e) {
    console.error("saldo", e);
    if (e instanceof GeminiSaturado) return { ok: false, error: "Gemini está saturado en este momento. Probá en un rato." };
    return { ok: false, error: "No encontré un saldo en la captura." };
  }
}
