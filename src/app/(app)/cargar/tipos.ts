import type { Moneda } from "@/lib/formato";
import { centavos, deCentavos, type TipoCarga } from "@/lib/validaciones";

// Fuera del componente de cliente: las páginas (servidor) también lo usan.
export type TipoUI = TipoCarga | "arqueo";
export const TIPOS: { tipo: TipoUI; nombre: string; emoji: string }[] = [
  { tipo: "gasto", nombre: "Gasto", emoji: "💸" },
  { tipo: "gasto_compartido", nombre: "Compartido", emoji: "👥" },
  { tipo: "ingreso", nombre: "Ingreso", emoji: "💰" },
  { tipo: "transferencia", nombre: "Transferencia", emoji: "🔄" },
  { tipo: "preste", nombre: "Presté", emoji: "📤" },
  { tipo: "me_devolvieron", nombre: "Me devolvieron", emoji: "📥" },
  { tipo: "debo", nombre: "Debo", emoji: "🧾" },
  { tipo: "le_pague", nombre: "Le pagué", emoji: "🤝" },
  { tipo: "arqueo", nombre: "Arqueo", emoji: "⚖️" },
];
export const esTipoUI = (t: unknown): t is TipoUI => TIPOS.some((x) => x.tipo === t);

export type PersonaSel = { id?: string; nombre: string };

/** Con qué arranca el formulario: vacío, precargado desde un link (persona, monto, fijo) o un movimiento a editar. */
export type Inicial = {
  tipo: TipoUI;
  monto?: string;
  cuentaId?: string | null;
  destinoId?: string | null;
  montoDestino?: string;
  categoriaId?: string | null;
  fijoId?: string | null;
  personas?: PersonaSel[];
  miParte?: string | null;
  partes?: string[] | null;
  moneda?: Moneda;
  cliente?: string;
  fecha?: string;
  detalle?: string;
};

/** "1500.50" (base) → "1500,5" (como lo escribe el usuario). */
export const aTexto = (decimal: string) => deCentavos(centavos(decimal)).replace(/\.00$/, "").replace(".", ",");

type Ref = { id?: string; nombre?: string; monto?: string };
type CatalogoNombres = { personas: { id: string; nombre: string }[]; clientes: { id: string; nombre: string }[] };

/** Un borrador de voz (datos como los valida esquemaMovimiento, quizás incompletos) → estado inicial del formulario. */
export function datosAInicial(d: Record<string, unknown>, c: CatalogoNombres): Inicial {
  const s = (k: string) => (typeof d[k] === "string" ? (d[k] as string) : undefined);
  const nombre = (r: Ref, lista: { id: string; nombre: string }[]) => (r.id ? lista.find((x) => x.id === r.id)?.nombre : r.nombre) ?? "";
  const refs = (Array.isArray(d.personas) ? d.personas : d.persona ? [d.persona] : []) as Ref[];
  const m = s("monto");
  const tipo = esTipoUI(d.tipo) ? d.tipo : "gasto";
  return {
    tipo,
    monto: m ? aTexto(m) : "",
    cuentaId: s("cuenta_id") ?? null,
    destinoId: s("cuenta_destino_id") ?? null,
    montoDestino: s("monto_destino") ? aTexto(s("monto_destino")!) : "",
    categoriaId: s("categoria_id") ?? null,
    personas: refs.map((r) => ({ id: r.id, nombre: nombre(r, c.personas) })),
    miParte: tipo === "gasto_compartido" && s("mi_parte") ? aTexto(s("mi_parte")!) : null,
    partes: tipo === "gasto_compartido" ? refs.map((r) => (r.monto ? aTexto(r.monto) : "")) : null,
    moneda: s("moneda") === "USD" ? "USD" : undefined,
    cliente: d.cliente ? nombre(d.cliente as Ref, c.clientes) : undefined,
    fecha: s("fecha"),
    detalle: s("detalle"),
  };
}
