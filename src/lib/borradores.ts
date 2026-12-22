import { z } from "zod";
import { centavos, deCentavos, esquemaMovimiento, repartir } from "./validaciones.ts";

/** Lo que le pedimos a Gemini: movimientos con nombres (no ids), tal como los dijo el usuario. */
export const esquemaSalidaVoz = z.object({
  transcripcion: z.string().describe("Lo que dijo el usuario, textual."),
  movimientos: z.array(
    z.object({
      tipo: z.enum(["gasto", "gasto_compartido", "ingreso", "transferencia", "preste", "me_devolvieron", "debo", "le_pague"]),
      monto: z.number().nullable().describe("Monto total en números. En compartido, el total pagado."),
      cuenta: z.string().nullable().describe("Nombre exacto de una de las cuentas, o null si no queda claro."),
      cuenta_destino: z.string().nullable().describe("Solo transferencia: cuenta a la que llega."),
      monto_destino: z.number().nullable().describe("Solo transferencia entre monedas: cuánto llegó."),
      categoria: z.string().nullable().describe("Nombre exacto de una categoría (de gasto o, en ingresos, de fuente)."),
      personas: z.array(z.object({ nombre: z.string(), monto: z.number().nullable() })).describe("Con quién. En compartido, cada uno con su parte si la dijo."),
      mi_parte: z.number().nullable().describe("Solo compartido: cuánto era mío, si lo dijo."),
      cliente: z.string().nullable().describe("Solo ingreso freelance: el cliente."),
      moneda: z.enum(["ARS", "USD"]).nullable().describe("Solo 'debo': moneda de la deuda."),
      fecha: z.string().nullable().describe("YYYY-MM-DD. Hoy si no dijo otra cosa."),
      detalle: z.string().nullable().describe("Descripción corta (en qué fue), o null."),
      dudas: z.array(z.string()).describe("Campos que no quedaron claros: monto, cuenta, categoria, persona, fecha."),
    }),
  ),
});
export type SalidaVoz = z.infer<typeof esquemaSalidaVoz>;

type Catalogo = {
  cuentas: { id: string; nombre: string; moneda: string }[];
  categorias: { id: string; nombre: string; tipo: string }[];
  personas: { id: string; nombre: string }[];
  clientes: { id: string; nombre: string }[];
};

export type Borrador = { datos: Record<string, unknown>; error: string | null; dudas: string[] };

const norma = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
function buscar<T extends { nombre: string }>(lista: T[], nombre: string | null): T | undefined {
  if (!nombre) return undefined;
  const n = norma(nombre);
  return lista.find((x) => norma(x.nombre) === n) ?? lista.find((x) => norma(x.nombre).includes(n) || n.includes(norma(x.nombre)));
}
const aDecimal = (n: number | null) => (n === null || !Number.isFinite(n) || n < 0 ? undefined : deCentavos(Math.round(n * 100)));

/** Pasa la salida de Gemini a borradores con ids reales, validados con el mismo esquema de Cargar. */
export function aBorradores(salida: SalidaVoz, c: Catalogo, hoy: string): Borrador[] {
  return salida.movimientos.map((m) => {
    const dudas = new Set(m.dudas);
    const cuenta = buscar(c.cuentas, m.cuenta);
    if (m.tipo !== "debo" && !cuenta) dudas.add("cuenta");
    const tipoCat = m.tipo === "ingreso" ? "ingreso" : "gasto";
    const categoria = buscar(c.categorias.filter((x) => x.tipo === tipoCat), m.categoria);
    const ref = (nombre: string) => {
      const p = buscar(c.personas, nombre);
      return p ? { id: p.id } : { nombre: nombre.trim() };
    };
    const fecha = m.fecha && /^\d{4}-\d{2}-\d{2}$/.test(m.fecha) && m.fecha <= hoy ? m.fecha : hoy;
    const monto = aDecimal(m.monto);
    if (!monto) dudas.add("monto");
    const base = { tipo: m.tipo, fecha, monto, detalle: m.detalle?.trim() || undefined, cuenta_id: cuenta?.id };

    let datos: Record<string, unknown>;
    switch (m.tipo) {
      case "gasto":
        datos = { ...base, categoria_id: categoria?.id };
        break;
      case "gasto_compartido": {
        const total = monto ? centavos(monto) : 0;
        const dichas = m.personas.map((p) => (p.monto === null ? null : Math.round(p.monto * 100)));
        let mia = m.mi_parte === null ? null : Math.round(m.mi_parte * 100);
        let partes: number[];
        if (dichas.every((x) => x !== null) && mia === null) {
          partes = dichas as number[];
          mia = total - partes.reduce((a, b) => a + b, 0);
        } else if (mia !== null) {
          partes = repartir(total - mia, m.personas.length);
        } else {
          // Partes iguales: la última (la más chica) es la mía, como en el formulario.
          const iguales = repartir(total, m.personas.length + 1);
          mia = iguales.at(-1) ?? 0;
          partes = iguales.slice(0, -1);
        }
        datos = {
          ...base,
          categoria_id: categoria?.id,
          mi_parte: deCentavos(Math.max(mia, 0)),
          personas: m.personas.map((p, i) => ({ ...ref(p.nombre), monto: deCentavos(partes[i] ?? 0) })),
        };
        break;
      }
      case "ingreso": {
        const cliente = m.cliente?.trim();
        const existente = buscar(c.clientes, cliente ?? null);
        datos = { ...base, categoria_id: categoria?.id, cliente: cliente ? (existente ? { id: existente.id } : { nombre: cliente }) : undefined };
        break;
      }
      case "transferencia": {
        const destino = buscar(c.cuentas, m.cuenta_destino);
        if (!destino) dudas.add("cuenta");
        const cambia = destino && cuenta && destino.moneda !== cuenta.moneda;
        datos = { ...base, cuenta_destino_id: destino?.id, monto_destino: cambia ? aDecimal(m.monto_destino) : undefined };
        break;
      }
      case "debo":
        datos = { ...base, cuenta_id: undefined, moneda: m.moneda ?? "ARS", categoria_id: categoria?.id, persona: m.personas[0] && ref(m.personas[0].nombre) };
        break;
      default:
        datos = { ...base, persona: m.personas[0] && ref(m.personas[0].nombre) };
    }
    if (["gasto", "gasto_compartido", "ingreso", "debo"].includes(m.tipo) && !categoria) dudas.add("categoria");
    const r = esquemaMovimiento.safeParse(datos);
    return { datos, error: r.success ? null : (r.error.issues[0]?.message ?? "Revisá los datos."), dudas: [...dudas] };
  });
}
