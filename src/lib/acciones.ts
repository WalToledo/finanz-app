import { revalidatePath } from "next/cache";

export type Resultado<T> = { ok: true; dato: T } | { ok: false; error: string };

/** Los errores de las funciones SQL con errcode P0001 traen un mensaje para el usuario; el resto, genérico. */
export function aError(e: unknown): { ok: false; error: string } {
  if (e && typeof e === "object" && "code" in e && e.code === "P0001" && "message" in e) {
    return { ok: false, error: String(e.message) };
  }
  console.error(e);
  return { ok: false, error: "No se pudo guardar. Probá de nuevo." };
}

export function refrescar() {
  revalidatePath("/", "layout");
}
