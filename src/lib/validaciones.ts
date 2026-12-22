import { z } from "zod";

/** Monto como string decimal con punto ("15000", "2181.59"): así viaja a Postgres sin pasar por floats. */
const monto = z
  .string()
  .regex(/^\d{1,12}(\.\d{1,2})?$/, "Poné un monto válido.")
  .refine((v) => /[1-9]/.test(v), "El monto tiene que ser mayor a cero.");
const montoOCero = z.string().regex(/^\d{1,12}(\.\d{1,2})?$/, "Poné un monto válido.");
const id = (mensaje: string) => z.uuid(mensaje);
const fecha = z.iso.date("Poné una fecha válida.");
const detalle = z.string().trim().max(200).optional();
const nombre = z.string().trim().min(1, "Falta el nombre.").max(60);

/** Persona o cliente: uno que ya existe (id) o uno nuevo (nombre); la base lo crea si no está. */
export const referencia = z.union([z.object({ id: id("Elegí una persona.") }), z.object({ nombre })], "Elegí una persona.");
const personaConMonto = z.union([
  z.object({ id: id("Elegí una persona."), monto }),
  z.object({ nombre, monto }),
]);

const base = { fecha, monto, detalle };
const cuenta = id("Elegí una cuenta.");
const categoria = id("Elegí una categoría.");

export const esquemaMovimiento = z
  .discriminatedUnion("tipo", [
    z.object({ tipo: z.literal("gasto"), ...base, cuenta_id: cuenta, categoria_id: categoria, gasto_fijo_id: z.uuid().optional() }),
    z.object({
      tipo: z.literal("gasto_compartido"),
      ...base,
      cuenta_id: cuenta,
      categoria_id: categoria,
      mi_parte: montoOCero,
      personas: z.array(personaConMonto).min(1, "Elegí con quién lo compartiste."),
    }),
    z.object({ tipo: z.literal("ingreso"), ...base, cuenta_id: cuenta, categoria_id: categoria, cliente: referencia.optional() }),
    z.object({
      tipo: z.literal("transferencia"),
      ...base,
      cuenta_id: cuenta,
      cuenta_destino_id: id("Elegí a qué cuenta va."),
      monto_destino: monto.optional(),
    }),
    z.object({ tipo: z.literal("preste"), ...base, cuenta_id: cuenta, persona: referencia }),
    z.object({ tipo: z.literal("me_devolvieron"), ...base, cuenta_id: cuenta, persona: referencia }),
    z.object({ tipo: z.literal("le_pague"), ...base, cuenta_id: cuenta, persona: referencia }),
    z.object({ tipo: z.literal("debo"), ...base, moneda: z.enum(["ARS", "USD"]), categoria_id: categoria, persona: referencia }),
  ])
  .superRefine((m, ctx) => {
    if (m.tipo === "gasto_compartido") {
      const suma = m.personas.reduce((s, p) => s + centavos(p.monto), centavos(m.mi_parte));
      if (suma !== centavos(m.monto)) ctx.addIssue({ code: "custom", path: ["personas"], message: "Las partes no suman el total." });
    }
    if (m.tipo === "transferencia" && m.cuenta_destino_id === m.cuenta_id) {
      ctx.addIssue({ code: "custom", path: ["cuenta_destino_id"], message: "Elegí dos cuentas distintas." });
    }
  });

export type NuevoMovimiento = z.infer<typeof esquemaMovimiento>;
export type TipoCarga = NuevoMovimiento["tipo"];

/** El arqueo es siempre a hoy: se compara con el saldo de ahora. */
export const esquemaArqueo = z.object({ cuenta_id: cuenta, contado: montoOCero });
export type Arqueo = z.infer<typeof esquemaArqueo>;

export const esquemaCobro = z.object({
  cliente: z.union([z.object({ id: id("Elegí un cliente.") }), z.object({ nombre })], "Elegí un cliente."),
  trabajo: z.string().trim().min(1, "Contá qué trabajo fue.").max(200),
  monto,
  moneda: z.enum(["ARS", "USD"]),
  fecha,
});

/** monto: solo si la cuenta es de otra moneda que el cobro (lo que entró, en la moneda de la cuenta). */
export const esquemaCobrar = z.object({ cobro_id: z.uuid(), cuenta_id: cuenta, fecha, monto: monto.optional() });

/** "2181.59" → 218159. Entero, para sumar plata sin floats. */
export function centavos(v: string): number {
  const [entero, dec = ""] = v.split(".");
  return Number(entero) * 100 + Number((dec + "00").slice(0, 2));
}

/** 218159 → "2181.59" */
export function deCentavos(c: number): string {
  const signo = c < 0 ? "-" : "";
  const abs = Math.abs(c);
  return `${signo}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

/** Lo que escribe el usuario ("1500,5") → decimal con punto ("1500.5"). */
export const aDecimal = (texto: string) => texto.replace(/\./g, "").replace(",", ".");

/** Reparte un total en n partes iguales; los centavos que sobran van a las primeras. */
export function repartir(totalCentavos: number, n: number): number[] {
  if (n <= 0) return [];
  const base = Math.floor(totalCentavos / n);
  return Array.from({ length: n }, (_, i) => base + (i < totalCentavos - base * n ? 1 : 0));
}
