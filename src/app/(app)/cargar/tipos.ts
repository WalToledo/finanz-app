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
