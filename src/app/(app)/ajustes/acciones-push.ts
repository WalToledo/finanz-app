"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { aError, type Resultado } from "@/lib/acciones";
import { enviarAUsuario } from "@/lib/push";
import { obtenerUsuario } from "@/lib/sesion";

const esquemaSuscripcion = z.object({
  endpoint: z.url().startsWith("https://").max(1000),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});

export async function suscribirPush(datos: unknown): Promise<Resultado<null>> {
  const r = esquemaSuscripcion.safeParse(datos);
  if (!r.success) return { ok: false, error: "Este dispositivo no devolvió una suscripción válida." };
  const { id: userId } = await obtenerUsuario();
  const { endpoint, keys } = r.data;
  try {
    await db
      .insertInto("push_suscripciones")
      .values({ user_id: userId, endpoint, p256dh: keys.p256dh, auth: keys.auth })
      .onConflict((oc) => oc.column("endpoint").doUpdateSet({ user_id: userId, p256dh: keys.p256dh, auth: keys.auth }))
      .execute();
    return { ok: true, dato: null };
  } catch (e) {
    return aError(e);
  }
}

export async function desuscribirPush(endpoint: string): Promise<Resultado<null>> {
  const { id: userId } = await obtenerUsuario();
  await db.deleteFrom("push_suscripciones").where("endpoint", "=", endpoint).where("user_id", "=", userId).execute();
  return { ok: true, dato: null };
}

export async function probarPush(): Promise<Resultado<number>> {
  const { id: userId } = await obtenerUsuario();
  try {
    const n = await enviarAUsuario(userId, { titulo: "Finanzas", cuerpo: "Las notificaciones andan ✅", url: "/ajustes", tag: "prueba" });
    return n > 0 ? { ok: true, dato: n } : { ok: false, error: "No hay dispositivos activos." };
  } catch (e) {
    return aError(e);
  }
}
