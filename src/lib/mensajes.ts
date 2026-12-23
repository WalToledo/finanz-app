import { formatearFecha, formatearMonto, type Moneda } from "./formato.ts";

const TIPO: Record<string, string> = { gasto_compartido: "Gasto compartido", preste: "Presté", me_devolvieron: "Me devolvieron", le_pague: "Le pagué", debo: "Debo" };

type Mov = { fecha: string; tipo: string; detalle: string | null; monto: string; moneda: string };

/** Mensaje para mandarle a la persona: saldo neto + últimos movimientos. */
export function mensajePersona(nombre: string, saldo: string, moneda: string, historial: Mov[]): string {
  const n = Number(saldo);
  const monto = formatearMonto(saldo.replace("-", ""), moneda as Moneda);
  const cabeza =
    n > 0 ? `Hola ${nombre}! Te paso lo que quedó pendiente: me debés ${monto}.` : `Hola ${nombre}! Te paso lo que quedó pendiente: te debo ${monto}.`;
  const filas = historial
    .filter((m) => m.moneda === moneda)
    .slice(0, 10)
    .map((m) => `• ${[formatearFecha(m.fecha), TIPO[m.tipo] ?? m.tipo, m.detalle, formatearMonto(m.monto, m.moneda as Moneda)].filter(Boolean).join(" · ")}`);
  return filas.length ? `${cabeza}\n\n${filas.join("\n")}` : cabeza;
}

export function mensajeCobro(c: { cliente: string; trabajo: string; monto: string; moneda: string; fecha: string; nota?: string | null }): string {
  const base = `Hola ${c.cliente}! Te paso lo pendiente de ${c.trabajo}: ${formatearMonto(c.monto, c.moneda as Moneda)} (desde el ${formatearFecha(c.fecha)}).`;
  return c.nota ? `${base}\n${c.nota}` : base;
}
