/** Hoy en Argentina como YYYY-MM-DD (en-CA da ese formato). */
export const hoyAR = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());

/** Suma meses a un 'YYYY-MM'. */
export function moverMes(mes: string, delta: number) {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** 'YYYY-MM' → "Diciembre de 2026" (o "dic" con corto). */
export function nombreMes(mes: string, corto = false) {
  const [a, m] = mes.split("-").map(Number);
  const opciones: Intl.DateTimeFormatOptions = corto ? { month: "short" } : { month: "long", year: "numeric" };
  const t = new Intl.DateTimeFormat("es-AR", { ...opciones, timeZone: "UTC" }).format(new Date(Date.UTC(a, m - 1, 15)));
  return corto ? t.replace(".", "") : t.charAt(0).toUpperCase() + t.slice(1);
}

/** Valida un ?mes=YYYY-MM: si no es válido o es futuro, el mes actual. */
export function mesDeQuery(valor: string | string[] | undefined) {
  const esteMes = hoyAR().slice(0, 7);
  const v = Array.isArray(valor) ? valor[0] : valor;
  return v && /^\d{4}-(0[1-9]|1[0-2])$/.test(v) && v <= esteMes ? v : esteMes;
}
