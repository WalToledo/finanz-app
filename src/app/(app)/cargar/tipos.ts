import type { TipoCarga } from "@/lib/validaciones";

// Fuera del componente de cliente: la página (servidor) también la usa.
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
