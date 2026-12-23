"use client";

import { Bell } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ListaAgrupada } from "@/components/lista-agrupada";
import { desuscribirPush, probarPush, suscribirPush } from "./acciones-push";

type Estado = "cargando" | "sin-soporte" | "instalar" | "bloqueadas" | "apagadas" | "activas";

function claveAplicacion(base64: string) {
  const b64 = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

async function suscripcionActual() {
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

export function Notificaciones() {
  const [estado, setEstado] = useState<Estado>("cargando");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    (async () => {
      const ios = /iPhone|iPad/.test(navigator.userAgent);
      const instalada = window.matchMedia("(display-mode: standalone)").matches;
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) return setEstado(ios && !instalada ? "instalar" : "sin-soporte");
      if (Notification.permission === "denied") return setEstado("bloqueadas");
      setEstado((await suscripcionActual()) ? "activas" : "apagadas");
    })().catch(() => setEstado("sin-soporte"));
  }, []);

  async function activar() {
    setOcupado(true);
    try {
      // En iOS el pedido de permiso tiene que salir de un toque del usuario: este handler.
      if ((await Notification.requestPermission()) !== "granted") return setEstado("bloqueadas");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: claveAplicacion(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""),
      });
      const r = await suscribirPush(sub.toJSON());
      if (!r.ok) {
        await sub.unsubscribe();
        return void toast.error(r.error);
      }
      setEstado("activas");
      toast("Notificaciones activadas");
    } catch (e) {
      console.error(e);
      toast.error("No se pudieron activar.");
    } finally {
      setOcupado(false);
    }
  }

  async function desactivar() {
    setOcupado(true);
    const sub = await suscripcionActual();
    if (sub) {
      await desuscribirPush(sub.endpoint);
      await sub.unsubscribe();
    }
    setEstado("apagadas");
    setOcupado(false);
  }

  async function probar() {
    const r = await probarPush();
    if (r.ok) toast("Te mandé una de prueba.");
    else toast.error(r.error);
  }

  const boton = "flex min-h-11 w-full items-center px-4 py-2.5 text-left text-[15px] font-medium disabled:opacity-60";
  const texto: Record<Estado, string> = {
    cargando: "…",
    "sin-soporte": "Este navegador no soporta notificaciones.",
    instalar: "Para recibir avisos, agregá la app a tu pantalla de inicio (Compartir → Agregar a inicio) y abrila desde ahí.",
    bloqueadas: "Están bloqueadas. Activalas en Ajustes del iPhone → Notificaciones → Finanzas.",
    apagadas: "Resumen del domingo, recordatorio si no cargás, fijos por vencer y backup del mes.",
    activas: "Activadas en este dispositivo.",
  };

  return (
    <ListaAgrupada titulo="Notificaciones">
      <li className="etiqueta px-4 py-3">{texto[estado]}</li>
      {estado === "apagadas" && (
        <li className="border-t border-border">
          <button type="button" onClick={activar} disabled={ocupado} className={`${boton} text-primary`}>
            <Bell aria-hidden size={20} className="mr-1.5" />Activar notificaciones
          </button>
        </li>
      )}
      {estado === "activas" && (
        <>
          <li className="border-t border-border">
            <button type="button" onClick={probar} className={`${boton} text-primary`}>
              Mandar una de prueba
            </button>
          </li>
          <li className="border-t border-border">
            <button type="button" onClick={desactivar} disabled={ocupado} className={`${boton} text-gasto`}>
              Desactivar
            </button>
          </li>
        </>
      )}
    </ListaAgrupada>
  );
}
