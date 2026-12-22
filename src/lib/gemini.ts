import { z } from "zod";
import { esquemaSalidaVoz, type SalidaVoz } from "@/lib/borradores";

// Server Actions aceptan hasta 1 MB por defecto: el audio se corta antes (unos 30 s en el iPhone).
export const MAX_AUDIO = 900 * 1024;
const MODELO = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";

// Sin "$schema": la API acepta el subconjunto de JSON Schema de la respuesta.
const esquemaJson: Record<string, unknown> = z.toJSONSchema(esquemaSalidaVoz);
delete esquemaJson.$schema;

export const vozDisponible = () => Boolean(process.env.GEMINI_API_KEY);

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
No inventes datos: lo que no dijo va en null y en dudas.`;
}

/** Manda el audio (o el texto) a Gemini y devuelve los movimientos que entendió, ya validados en forma. */
export async function interpretar(entrada: { audio?: { datos: Buffer; tipo: string }; texto?: string }, c: Contexto): Promise<SalidaVoz> {
  const clave = process.env.GEMINI_API_KEY;
  if (!clave) throw new Error("Falta GEMINI_API_KEY.");
  const partes: object[] = [];
  if (entrada.audio) partes.push({ inline_data: { mime_type: entrada.audio.tipo, data: entrada.audio.datos.toString("base64") } });
  partes.push({ text: entrada.texto ? `El usuario escribió: ${entrada.texto}` : "Interpretá el audio." });

  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": clave },
    signal: AbortSignal.timeout(25_000),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: instrucciones(c) }] },
      contents: [{ role: "user", parts: partes }],
      generationConfig: { responseMimeType: "application/json", responseJsonSchema: esquemaJson, temperature: 0 },
    }),
  });
  if (!r.ok) throw new Error(`Gemini respondió ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const json = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const texto = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  return esquemaSalidaVoz.parse(JSON.parse(texto));
}
