import { z } from "zod";
import { esquemaSalidaVoz, type SalidaVoz } from "@/lib/borradores";

// Server Actions aceptan hasta 1 MB por defecto: el audio se corta antes (unos 30 s en el iPhone)
// y las capturas se achican en el celular antes de mandarlas.
export const MAX_AUDIO = 900 * 1024;
export const MAX_IMAGEN = 900 * 1024;
const MODELO = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";
// Si el principal está saturado (503/429) o no contesta a tiempo, probamos con otro flash.
const MODELOS = [MODELO, "gemini-3.5-flash-lite"];

export class GeminiSaturado extends Error {}

// Sin "$schema": la API acepta el subconjunto de JSON Schema de la respuesta.
const esquemaJson: Record<string, unknown> = z.toJSONSchema(esquemaSalidaVoz);
delete esquemaJson.$schema;

export const vozDisponible = () => Boolean(process.env.GEMINI_API_KEY);

type Archivo = { datos: Buffer; tipo: string };
type Contexto = { hoy: string; cuentas: string[]; categoriasGasto: string[]; fuentesIngreso: string[]; personas: string[]; clientes: string[] };

function instrucciones(c: Contexto) {
  return `Sos el asistente de carga de una app de finanzas personales en Argentina. El usuario dicta (en rioplatense) uno o varios movimientos de plata.
Devolvé cada movimiento por separado. Hoy es ${c.hoy} (zona Argentina): resolvé "ayer", "el viernes", etc. a una fecha YYYY-MM-DD, nunca futura.
Montos: "cinco lucas" = 5000, "una luca" = 1000, "mil quinientos" = 1500, "dos palos" = 2000000, "cien verdes/dólares" = 100.
Tipos: gasto (pagué yo solo), gasto_compartido (pagué entre varios: monto = total), ingreso (me entró plata; categoria = fuente), transferencia (entre mis cuentas o compra/venta de dólares), preste, me_devolvieron, debo (otro pagó algo mío: sin cuenta), le_pague (le devolví a alguien).
Usá SOLO estos nombres exactos (o null si no encaja ninguno, y anotalo en dudas):
- Cuentas: ${c.cuentas.join(", ")}
- Categorías de gasto: ${c.categoriasGasto.join(", ")}
- Fuentes de ingreso: ${c.fuentesIngreso.join(", ")}
- Personas conocidas: ${c.personas.join(", ") || "(ninguna)"}  (si nombra a alguien nuevo, usá el nombre que dijo)
- Clientes: ${c.clientes.join(", ") || "(ninguno)"}
Si dice "dólares" y ninguna cuenta en dólares encaja, dejá cuenta en null. Si dice "efectivo" sin moneda, es la de pesos.
No inventes datos: lo que no dijo va en null y en dudas. Si no queda claro qué tipo de movimiento es, agregá "tipo" a dudas.
Si llega una imagen, es una captura de un comprobante, ticket o de la lista de movimientos de una app (Mercado Pago, un banco):
- Extraé cada movimiento que se vea, con su fecha (si no se ve, hoy) y monto.
- En "detalle" poné a quién o de quién tal como figura (ej: "Carrefour", "Juan Pérez", "YPF"), sin palabras como "Transferencia" o "Pago": el usuario tiene que reconocer cuál es.
- Pagos y compras a comercios son gastos; cobros de sueldo o clientes son ingresos.
- Transferencias enviadas a una persona o recibidas de una persona pueden ser gasto, gasto_compartido, preste, le_pague, me_devolvieron o ingreso: elegí el más probable, poné a la persona en personas y SIEMPRE agregá "tipo" a dudas para que el usuario lo confirme.
- Si la captura es de Mercado Pago (o de un banco) y hay una cuenta con ese nombre, usala como cuenta.
- Ignorá saldos, promociones, rendimientos chicos de la cuenta y movimientos rechazados o cancelados.
- En "transcripcion" poné una línea corta de qué se ve (ej: "Comprobante de Mercado Pago: pago a Carrefour").`;
}

/** Un pedido a Gemini con salida JSON: prueba los modelos en orden y devuelve el JSON ya parseado (sin validar). */
async function pedir(sistema: string, partes: object[], esquema: Record<string, unknown>): Promise<unknown> {
  const clave = process.env.GEMINI_API_KEY;
  if (!clave) throw new Error("Falta GEMINI_API_KEY.");
  const cuerpo = JSON.stringify({
    systemInstruction: { parts: [{ text: sistema }] },
    contents: [{ role: "user", parts: partes }],
    generationConfig: { responseMimeType: "application/json", responseJsonSchema: esquema, temperature: 0 },
  });
  let r: Response | undefined;
  for (const modelo of MODELOS) {
    try {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": clave },
        signal: AbortSignal.timeout(modelo === MODELO ? 20_000 : 25_000), // el principal, si tarda, cede al rápido
        body: cuerpo,
      });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "TimeoutError")) throw e;
      r = undefined; // no contestó a tiempo: probamos el siguiente
      continue;
    }
    if (r.status !== 503 && r.status !== 429) break;
  }
  if (!r || r.status === 503 || r.status === 429) throw new GeminiSaturado(`Gemini saturado (${r?.status ?? "timeout"}).`);
  if (!r.ok) throw new Error(`Gemini respondió ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const json = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  return JSON.parse(json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "");
}

const datosInline = (a: Archivo) => ({ inline_data: { mime_type: a.tipo, data: a.datos.toString("base64") } });

/** Manda el audio, la captura o el texto a Gemini y devuelve los movimientos que entendió, ya validados en forma. */
export async function interpretar(entrada: { audio?: Archivo; imagen?: Archivo; texto?: string }, c: Contexto): Promise<SalidaVoz> {
  const archivo = entrada.audio ?? entrada.imagen;
  const partes: object[] = archivo ? [datosInline(archivo)] : [];
  partes.push({ text: entrada.texto ? `El usuario escribió: ${entrada.texto}` : entrada.imagen ? "Interpretá la captura." : "Interpretá el audio." });
  return esquemaSalidaVoz.parse(await pedir(instrucciones(c), partes, esquemaJson));
}

const esquemaSaldo = z.object({
  cuenta: z.string().nullable().describe("Nombre exacto de una de las cuentas, o null si no queda claro."),
  saldo: z.number().nullable().describe("Saldo disponible en números, sin símbolos. null si no se ve."),
  moneda: z.enum(["ARS", "USD"]).nullable(),
});
export type SaldoLeido = z.infer<typeof esquemaSaldo>;
const esquemaSaldoJson: Record<string, unknown> = z.toJSONSchema(esquemaSaldo);
delete esquemaSaldoJson.$schema;

/** Lee de una captura de la pantalla principal de un banco o billetera el saldo disponible y a qué cuenta corresponde. */
export async function leerSaldo(imagen: Archivo, cuentas: string[]): Promise<SaldoLeido> {
  const sistema = `Sos el asistente de una app de finanzas personales en Argentina. Te llega una captura de la pantalla principal de una app de banco o billetera (Mercado Pago, Ualá, un banco, etc.).
Leé el SALDO DISPONIBLE que muestra la cuenta (el número grande: "Disponible", "Dinero disponible" o el saldo de la cuenta). No uses movimientos, inversiones, rendimientos, límites de tarjeta ni deudas.
Formato argentino: "$ 47.044,50" es 47044.50 (el punto separa miles y la coma los decimales). Devolvé un número, sin símbolos.
Elegí a cuál de estas cuentas corresponde, con el nombre exacto, o null si ninguna encaja: ${cuentas.join(", ")}.
Si la captura es de Mercado Pago y hay una cuenta con ese nombre, usala. Moneda: ARS para pesos, USD si el saldo es en dólares.
Si no se ve un saldo, devolvé saldo en null. No inventes nada.`;
  return esquemaSaldo.parse(await pedir(sistema, [datosInline(imagen), { text: "Leé el saldo disponible." }], esquemaSaldoJson));
}
