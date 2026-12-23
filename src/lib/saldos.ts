import { aDecimal, centavos } from "./validaciones.ts";

/** "-1234.50" → -123450 (centavos() solo entiende positivos). */
export function aCentavos(saldo: string): number {
  return saldo.startsWith("-") ? -centavos(saldo.slice(1)) : centavos(saldo);
}

/**
 * Lo escrito en un campo ("47.044,50") contra el saldo actual de la cuenta.
 * Devuelve la diferencia en centavos, o null si el campo está vacío, es inválido o no cambia nada.
 */
export function diferenciaSaldo(actual: string, escrito: string): number | null {
  const t = aDecimal(escrito.trim());
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(t)) return null;
  const dif = centavos(t) - aCentavos(actual);
  return dif === 0 ? null : dif;
}
