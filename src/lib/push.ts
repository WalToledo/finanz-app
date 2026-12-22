import { sendNotification, setVapidDetails } from "web-push";
import { sql } from "kysely";
import { db } from "@/lib/db";

export type Aviso = { titulo: string; cuerpo: string; url: string; tag?: string };

function configurar() {
  const { NEXT_PUBLIC_VAPID_PUBLIC_KEY: publica, VAPID_PRIVATE_KEY: privada, VAPID_SUBJECT: sujeto } = process.env;
  if (!publica || !privada || !sujeto) throw new Error("Faltan las claves VAPID.");
  setVapidDetails(sujeto, publica, privada);
}

/** Manda un aviso a todos los dispositivos del usuario. Borra las suscripciones vencidas (404/410). */
export async function enviarAUsuario(userId: string, aviso: Aviso) {
  configurar();
  const subs = await db.selectFrom("push_suscripciones").selectAll().where("user_id", "=", userId).execute();
  let enviados = 0;
  for (const s of subs) {
    try {
      await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(aviso), { TTL: 60 * 60 * 12 });
      enviados++;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) await db.deleteFrom("push_suscripciones").where("id", "=", s.id).execute();
      else console.error("push", status, e);
    }
  }
  return enviados;
}

/** Corre un cron: pide a la base los avisos de ese tipo, reserva cada uno en push_envios y lo manda. */
export async function enviarAvisos(tipo: "semanal" | "diario") {
  const { rows } = await sql<{ user_id: string; tipo: string; clave: string; titulo: string; cuerpo: string; url: string }>`
    select * from avisos(${tipo})`.execute(db);
  let enviados = 0;
  for (const a of rows) {
    // Reservar antes de mandar: si el cron corre dos veces, el segundo no repite.
    const nuevo = await db
      .insertInto("push_envios")
      .values({ user_id: a.user_id, tipo: a.tipo, clave: a.clave })
      .onConflict((oc) => oc.doNothing())
      .returning("clave")
      .executeTakeFirst();
    if (!nuevo) continue;
    enviados += await enviarAUsuario(a.user_id, { titulo: a.titulo, cuerpo: a.cuerpo, url: a.url, tag: a.tipo });
  }
  return { avisos: rows.length, enviados };
}
