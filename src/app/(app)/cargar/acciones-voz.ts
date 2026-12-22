"use server";

import { z } from "zod";
import { pool } from "@/lib/db";
import { aError, refrescar, type Resultado } from "@/lib/acciones";
import { aBorradores, type Borrador } from "@/lib/borradores";
import { catalogos } from "@/lib/consultas/catalogos";
import { hoyAR } from "@/lib/fecha";
import { interpretar, MAX_AUDIO, vozDisponible } from "@/lib/gemini";
import { obtenerUsuario } from "@/lib/sesion";
import { esquemaMovimiento } from "@/lib/validaciones";

const TIPOS_AUDIO = /^audio\/(mp4|m4a|x-m4a|aac|webm|ogg|mpeg|wav)(;.*)?$/;

/** Audio (FormData "audio") o texto (FormData "texto") → borradores para confirmar. Nunca guarda. */
export async function interpretarCarga(form: FormData): Promise<Resultado<{ transcripcion: string; borradores: Borrador[] }>> {
  if (!vozDisponible()) return { ok: false, error: "La carga por voz no está configurada." };
  const { id: userId } = await obtenerUsuario();
  const audio = form.get("audio");
  const texto = String(form.get("texto") ?? "").trim().slice(0, 1000);
  let entrada: Parameters<typeof interpretar>[0];
  if (audio instanceof File && audio.size > 0) {
    if (audio.size > MAX_AUDIO) return { ok: false, error: "El audio es muy largo: probá con menos de 30 segundos." };
    const tipo = audio.type.split(";")[0];
    if (!TIPOS_AUDIO.test(audio.type)) return { ok: false, error: "No reconozco ese formato de audio." };
    entrada = { audio: { datos: Buffer.from(await audio.arrayBuffer()), tipo } };
  } else if (texto) {
    entrada = { texto };
  } else {
    return { ok: false, error: "No llegó nada para entender." };
  }

  const c = await catalogos(userId);
  const hoy = hoyAR();
  try {
    const salida = await interpretar(entrada, {
      hoy,
      cuentas: c.cuentas.map((x) => x.nombre),
      categoriasGasto: c.categorias.filter((x) => x.tipo === "gasto").map((x) => x.nombre),
      fuentesIngreso: c.categorias.filter((x) => x.tipo === "ingreso").map((x) => x.nombre),
      personas: c.personas.map((x) => x.nombre),
      clientes: c.clientes.map((x) => x.nombre),
    });
    if (salida.movimientos.length === 0) return { ok: false, error: `No encontré movimientos en: "${salida.transcripcion}"` };
    return { ok: true, dato: { transcripcion: salida.transcripcion, borradores: aBorradores(salida, c, hoy) } };
  } catch (e) {
    console.error("voz", e);
    return { ok: false, error: "No pude entenderlo. Probá de nuevo o escribilo." };
  }
}

const esquemaVarios = z.array(z.object({ datos: esquemaMovimiento, clave: z.uuid() })).min(1).max(20);

/** "Guardar todo": todos los borradores en una transacción (registrar_movimientos). */
export async function registrarVarios(items: unknown): Promise<Resultado<string[]>> {
  const r = esquemaVarios.safeParse(items);
  if (!r.success) return { ok: false, error: r.error.issues[0]?.message ?? "Revisá los movimientos." };
  const { id: userId } = await obtenerUsuario();
  const p = r.data.map(({ datos, clave }) => ({
    ...("persona" in datos ? { ...datos, persona: undefined, personas: [datos.persona] } : datos),
    clave,
  }));
  try {
    const { rows } = await pool.query<{ ids: string[] }>("select registrar_movimientos($1, $2::jsonb) as ids", [userId, JSON.stringify(p)]);
    refrescar();
    return { ok: true, dato: rows[0].ids };
  } catch (e) {
    return aError(e);
  }
}
