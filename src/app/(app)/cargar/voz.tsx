"use client";

import { PencilSimple } from "@phosphor-icons/react";
import { IconoTipo } from "@/components/icono-tipo";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Camera, Microphone, X } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import type { Borrador } from "@/lib/borradores";
import type { Catalogos } from "@/lib/consultas/catalogos";
import { formatearFecha, formatearMonto, type Moneda } from "@/lib/formato";
import { cn } from "@/lib/utils";
import { deshacer } from "./acciones";
import { interpretarCarga, registrarVarios } from "./acciones-voz";
import { FormularioCarga } from "./formulario-carga";
import { TIPOS, datosAInicial, type Inicial, type TipoUI } from "./tipos";

const MAX_SEGUNDOS = 30;
const MAX_BYTES = 900 * 1024;
type Item = Borrador & { clave: string };
type Estado = "quieto" | "escuchando" | "entendiendo";
const TIPOS_BORRADOR = TIPOS.filter((t) => t.tipo !== "arqueo");
const dudaTipo = (it: Item) => it.dudas.includes("tipo");

/** Cargar con 🎙️ o 📷: graba (mantener apretado), sube una captura o escribe, y muestra lo que entendió para confirmar. Nunca guarda solo. */
export function CargarConVoz({ c, inicial, hoy }: { c: Catalogos; inicial: Inicial; hoy: string }) {
  const router = useRouter();
  const [estado, setEstado] = useState<Estado>("quieto");
  const [segundos, setSegundos] = useState(0);
  const [escribiendo, setEscribiendo] = useState(false);
  const [texto, setTexto] = useState("");
  const [items, setItems] = useState<Item[] | null>(null);
  const [transcripcion, setTranscripcion] = useState("");
  const [editando, setEditando] = useState<{ i: number; tipo?: TipoUI } | null>(null);
  const [guardando, setGuardando] = useState(false);
  const grabador = useRef<{ rec: MediaRecorder; reloj: ReturnType<typeof setInterval>; corte: ReturnType<typeof setTimeout> } | null>(null);

  async function enviar(form: FormData) {
    setEstado("entendiendo");
    const r = await interpretarCarga(form);
    setEstado("quieto");
    if (!r.ok) {
      toast.error(r.error);
      setEscribiendo(true); // si falla, queda el campo para escribirlo
      return;
    }
    setTranscripcion(r.dato.transcripcion);
    if (!form.has("imagen")) setTexto(r.dato.transcripcion);
    setItems(r.dato.borradores.map((b) => ({ ...b, clave: crypto.randomUUID() })));
  }

  async function subirCaptura(archivo: File | undefined) {
    if (!archivo || estado !== "quieto") return;
    setEstado("entendiendo");
    const imagen = await achicar(archivo).catch(() => null);
    if (!imagen || imagen.size > MAX_BYTES) return void (setEstado("quieto"), toast.error("No pude abrir esa imagen."));
    const form = new FormData();
    form.set("imagen", new File([imagen], "captura.jpg", { type: "image/jpeg" }));
    void enviar(form);
  }

  async function empezar() {
    if (estado !== "quieto") return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const tipo = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find((t) => MediaRecorder.isTypeSupported(t));
      const rec = new MediaRecorder(stream, tipo ? { mimeType: tipo, audioBitsPerSecond: 64_000 } : undefined);
      const trozos: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && trozos.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const audio = new Blob(trozos, { type: rec.mimeType || tipo || "audio/mp4" });
        if (audio.size < 2000) return setEstado("quieto"); // toque sin hablar
        if (audio.size > MAX_BYTES) return void (setEstado("quieto"), toast.error("Muy largo: probá con menos de 30 segundos."));
        const form = new FormData();
        form.set("audio", new File([audio], "carga", { type: audio.type }));
        void enviar(form);
      };
      rec.start();
      setSegundos(0);
      const reloj = setInterval(() => setSegundos((s) => s + 1), 1000);
      const corte = setTimeout(terminar, MAX_SEGUNDOS * 1000);
      grabador.current = { rec, reloj, corte };
      setEstado("escuchando");
    } catch {
      toast.error("No pude usar el micrófono. Revisá el permiso en Ajustes del iPhone.");
      setEscribiendo(true);
    }
  }

  function terminar() {
    const g = grabador.current;
    if (!g) return;
    grabador.current = null;
    clearInterval(g.reloj);
    clearTimeout(g.corte);
    if (g.rec.state !== "inactive") g.rec.stop();
  }

  async function guardarTodo() {
    if (!items || guardando) return;
    if (items.some((i) => i.error)) return void toast.error("Corregí los que están en ámbar.");
    if (items.some(dudaTipo)) return void toast.error("Elegí qué fue cada uno de los que están en ámbar.");
    setGuardando(true);
    const r = await registrarVarios(items.map((i) => ({ datos: i.datos, clave: i.clave })));
    setGuardando(false);
    if (!r.ok) return void toast.error(r.error);
    toast(r.dato.length === 1 ? "Cargado" : `Cargados ${r.dato.length}`, {
      duration: 8000,
      action: {
        label: "Deshacer",
        onClick: async () => {
          for (const id of r.dato) await deshacer(id);
          toast("Listo, los borré.");
          router.refresh();
        },
      },
    });
    router.push("/");
  }

  // Corrigiendo un borrador: el mismo formulario de Cargar, que devuelve los datos sin guardar.
  if (items && editando !== null) {
    const item = items[editando.i];
    const inicialItem = datosAInicial(item.datos, c);
    return (
      <FormularioCarga
        key={item.clave}
        c={c}
        hoy={hoy}
        inicial={editando.tipo ? { ...inicialItem, tipo: editando.tipo } : inicialItem}
        borrador={{
          alCerrar: () => setEditando(null),
          alListo: (datos) => {
            setItems(items.map((x, i) => (i === editando.i ? { ...x, datos, error: null, dudas: [] } : x)));
            setEditando(null);
          },
        }}
      />
    );
  }

  if (items) {
    return (
      <div className="space-y-5 pb-28">
        <header className="flex items-center justify-between">
          <h1 className="titulo text-marca">¿Es esto?</h1>
          <button type="button" aria-label="Descartar todo" onClick={() => setItems(null)} className="presionable -mr-2 grid size-11 place-items-center text-muted-foreground">
            <X className="size-6" />
          </button>
        </header>
        {transcripcion && <p className="cuerpo text-muted-foreground">“{transcripcion}”</p>}
        <ul className="space-y-2">
          {items.map((it, i) => {
            const r = resumen(it.datos, c);
            return (
            <li key={it.clave}>
              <div
                className={cn(
                  "flex items-center gap-2 rounded-[var(--radius-lista)] border bg-card pl-4",
                  it.error || it.dudas.length ? "border-pendiente" : "border-transparent",
                )}
              >
                {/* Lo que falta lo marca el borde ámbar; el texto es para reconocer cuál movimiento es. */}
                <button type="button" onClick={() => setEditando({ i })} className="min-w-0 flex-1 py-3 text-left">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-[15px] font-medium">{r.titulo}</span>
                    <span className="shrink-0 text-[15px] font-semibold tabular-nums">{r.monto}</span>
                  </span>
                  <span className="etiqueta block truncate text-muted-foreground">{r.datos}</span>
                </button>
                <button type="button" aria-label="Descartar" onClick={() => setItems(items.filter((_, j) => j !== i))} className="presionable grid size-11 shrink-0 place-items-center text-muted-foreground">
                  <X className="size-5" />
                </button>
              </div>
              {/* Solo si no está claro qué fue: el mismo confirma; otro abre el formulario de ese tipo. Si no, se cambia tocando la tarjeta. */}
              {dudaTipo(it) && (
              <div role="group" aria-label="Qué fue" className="-mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
                {TIPOS_BORRADOR.map((t) => {
                  const actual = it.datos.tipo === t.tipo;
                  return (
                    <button
                      key={t.tipo}
                      type="button"
                      aria-pressed={actual}
                      onClick={() =>
                        actual
                          ? setItems(items.map((x, j) => (j === i ? { ...x, dudas: x.dudas.filter((d) => d !== "tipo") } : x)))
                          : setEditando({ i, tipo: t.tipo })
                      }
                      className={cn(
                        "presionable flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium",
                        actual ? "border-pendiente text-pendiente" : "border-border bg-card",
                      )}
                    >
                      <IconoTipo tipo={t.tipo} size={16} />
                      {t.nombre}
                    </button>
                  );
                })}
              </div>
              )}
            </li>
            );
          })}
        </ul>
        <div className="material pb-seguro fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-[var(--barra)] backdrop-blur-xl">
          <div className="mx-auto max-w-[430px] px-4 py-3">
            <Button onClick={guardarTodo} disabled={guardando || items.length === 0} className="h-12 w-full rounded-[var(--radius-boton)] text-base">
              {guardando ? "Guardando…" : items.length > 1 ? `Guardar todo (${items.length})` : "Guardar"}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mb-4 flex items-center gap-2">
        <button
          type="button"
          aria-label={estado === "escuchando" ? "Soltá para terminar" : "Mantené apretado para hablar"}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            void empezar();
          }}
          onPointerUp={terminar}
          onPointerCancel={terminar}
          onContextMenu={(e) => e.preventDefault()}
          disabled={estado === "entendiendo"}
          className={cn(
            "presionable flex h-12 flex-1 touch-none select-none items-center justify-center gap-2 rounded-[var(--radius-boton)] border text-[15px] font-medium [-webkit-touch-callout:none]",
            estado === "escuchando" ? "animate-pulse border-gasto bg-gasto text-white" : "border-border bg-card",
          )}
        >
          <Microphone aria-hidden className="size-5" />
          {estado === "escuchando" ? `Escuchando… ${segundos}s` : estado === "entendiendo" ? "Entendiendo…" : "Mantené para hablar"}
        </button>
        <label aria-label="Subir captura o comprobante" className="presionable grid h-12 cursor-pointer place-items-center rounded-[var(--radius-boton)] border border-border bg-card px-4 has-disabled:opacity-50">
          <Camera aria-hidden className="size-6" />
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={estado !== "quieto"}
            onChange={(e) => {
              void subirCaptura(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        <button type="button" onClick={() => setEscribiendo((v) => !v)} aria-label="Escribir en vez de hablar" className="presionable h-12 rounded-[var(--radius-boton)] border border-border bg-card px-4 text-[15px] font-medium">
          <PencilSimple aria-hidden size={22} />
        </button>
      </div>
      {escribiendo && (
        <form
          className="mb-5 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!texto.trim() || estado !== "quieto") return;
            const form = new FormData();
            form.set("texto", texto);
            void enviar(form);
          }}
        >
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={2}
            maxLength={1000}
            placeholder="Ej: le presté mil a Nico de Mercado Pago y gasté cinco lucas en el súper en efectivo"
            className="w-full rounded-[var(--radius-boton)] border border-border bg-card px-4 py-3 text-base outline-none focus:border-primary"
          />
          <Button type="submit" disabled={estado !== "quieto" || !texto.trim()} variant="secondary" className="h-11 w-full rounded-[var(--radius-boton)]">
            {estado === "entendiendo" ? "Entendiendo…" : "Entender"}
          </Button>
        </form>
      )}
      <FormularioCarga c={c} inicial={inicial} hoy={hoy} />
    </>
  );
}

/** Captura → JPEG de hasta 2000 px de lado: una de iPhone pasa de ~3 MB a unos 400 KB y entra en la Server Action. */
async function achicar(archivo: File): Promise<Blob> {
  const bitmap = await createImageBitmap(archivo);
  const escala = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(bitmap.width * escala);
  lienzo.height = Math.round(bitmap.height * escala);
  lienzo.getContext("2d")!.drawImage(bitmap, 0, 0, lienzo.width, lienzo.height);
  bitmap.close();
  return new Promise((ok, mal) => lienzo.toBlob((b) => (b ? ok(b) : mal(new Error("toBlob"))), "image/jpeg", 0.8));
}

/** Tarjeta de un borrador: a quién / de quién (o en qué), el monto, y "22/12/2026 · Mercado Pago · Súper". */
function resumen(d: Record<string, unknown>, c: Catalogos) {
  const cuenta = c.cuentas.find((x) => x.id === d.cuenta_id);
  const moneda = ((d.tipo === "debo" ? d.moneda : cuenta?.moneda) ?? "ARS") as Moneda;
  const refs = (Array.isArray(d.personas) ? d.personas : d.persona ? [d.persona] : []) as { id?: string; nombre?: string }[];
  const personas = refs.map((r) => (r.id ? c.personas.find((p) => p.id === r.id)?.nombre : r.nombre)).filter(Boolean);
  const categoria = c.categorias.find((x) => x.id === d.categoria_id)?.nombre;
  const detalle = typeof d.detalle === "string" ? d.detalle : null;
  return {
    titulo: [...new Set([personas.join(", "), detalle].filter(Boolean))].join(" · ") || categoria || (TIPOS.find((t) => t.tipo === d.tipo)?.nombre ?? "Movimiento"),
    monto: typeof d.monto === "string" ? formatearMonto(d.monto, moneda) : "¿monto?",
    datos: [typeof d.fecha === "string" ? formatearFecha(d.fecha) : null, cuenta?.nombre, categoria].filter(Boolean).join(" · "),
  };
}
