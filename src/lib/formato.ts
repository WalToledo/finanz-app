export type Moneda = "ARS" | "USD";

export type PartesMonto = {
  signo: "" | "−";
  prefijo: "$" | "US$";
  entero: string;
  decimales: string | null;
};

const TZ = "America/Argentina/Buenos_Aires";

// useGrouping "always": así 1500 sale "1.500" en todos los motores
const numero = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: "always",
});

/** Los numeric de Postgres llegan como string: se aceptan los dos. */
export function partesMonto(valor: number | string, moneda: Moneda): PartesMonto {
  const n = typeof valor === "string" ? Number(valor) : valor;
  if (!Number.isFinite(n)) throw new Error(`Monto inválido: ${valor}`);
  const partes = numero.formatToParts(Math.abs(n));
  const entero = partes
    .filter((p) => p.type === "integer" || p.type === "group")
    .map((p) => p.value)
    .join("");
  const fraccion = partes.find((p) => p.type === "fraction")?.value ?? "00";
  return {
    signo: n < 0 && entero + fraccion !== "000" ? "−" : "",
    prefijo: moneda === "USD" ? "US$" : "$",
    entero,
    decimales: fraccion === "00" ? null : fraccion,
  };
}

export function formatearMonto(valor: number | string, moneda: Moneda): string {
  const { signo, prefijo, entero, decimales } = partesMonto(valor, moneda);
  return `${signo}${prefijo} ${entero}${decimales ? `,${decimales}` : ""}`;
}

const fechaAR = new Intl.DateTimeFormat("es-AR", {
  timeZone: TZ,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** dd/mm/aaaa. Un `date` de Postgres ('2026-12-21') se toma tal cual, sin pasar por UTC. */
export function formatearFecha(fecha: string | Date): string {
  if (typeof fecha === "string") {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
    if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  }
  const d = typeof fecha === "string" ? new Date(fecha) : fecha;
  if (Number.isNaN(d.getTime())) throw new Error(`Fecha inválida: ${fecha}`);
  return fechaAR.format(d);
}
