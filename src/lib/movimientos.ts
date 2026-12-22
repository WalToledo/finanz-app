import type { Tono } from "@/components/monto";

const SALE = new Set(["gasto", "gasto_compartido", "preste", "le_pague", "debo"]);
const ENTRA = new Set(["ingreso", "me_devolvieron"]);

export const ICONO_TIPO: Record<string, string> = {
  saldo_inicial: "🏁",
  transferencia: "🔄",
  preste: "🤝",
  me_devolvieron: "🤝",
  le_pague: "🤝",
  debo: "🤝",
  ajuste: "⚖️",
};

export const NOMBRE_TIPO: Record<string, string> = {
  gasto: "Gasto",
  gasto_compartido: "Gasto compartido",
  ingreso: "Ingreso",
  saldo_inicial: "Saldo inicial",
  transferencia: "Transferencia",
  preste: "Presté",
  me_devolvieron: "Me devolvieron",
  le_pague: "Le pagué",
  debo: "Debo",
  ajuste: "Arqueo",
};

/** Cómo se muestra el monto en una lista: con signo y color según para dónde va la plata. */
export function montoVisible(tipo: string, monto: string): { valor: string; tono: Tono } {
  if (SALE.has(tipo)) return { valor: `-${monto}`, tono: "gasto" };
  if (ENTRA.has(tipo)) return { valor: monto, tono: "ingreso" };
  return { valor: monto, tono: "neutro" };
}
