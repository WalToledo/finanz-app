"use server";

import { db } from "@/lib/db";
import { aError, refrescar, type Resultado } from "@/lib/acciones";
import { obtenerUsuario } from "@/lib/sesion";
import { esEntidad, esquemasCatalogo, type Entidad } from "@/lib/validaciones";

const TABLA = {
  cuentas: "cuentas",
  categorias: "categorias",
  personas: "personas",
  clientes: "clientes",
  fijos: "gastos_fijos",
  meta: "metas",
} as const;

function errorGuardar(e: unknown) {
  if (e && typeof e === "object" && "code" in e && e.code === "23505") return { ok: false as const, error: "Ya existe uno con ese nombre." };
  return aError(e);
}

/** Crea (id null) o edita una fila de un catálogo. Siempre dentro del usuario de la sesión. */
export async function guardarCatalogo(entidad: string, id: string | null, datos: unknown): Promise<Resultado<string>> {
  if (!esEntidad(entidad)) return { ok: false, error: "No existe." };
  const r = esquemasCatalogo[entidad].safeParse(datos);
  if (!r.success) return { ok: false, error: r.error.issues[0]?.message ?? "Revisá los datos." };
  const { id: userId } = await obtenerUsuario();
  const valores: Record<string, unknown> = { ...r.data };
  // La categoría no cambia de tipo después de creada: sus movimientos dependen de eso.
  if (id && entidad === "categorias") delete valores.tipo;
  const tabla = TABLA[entidad];
  try {
    const fila = id
      ? await db
          .updateTable(tabla)
          .set(valores)
          .where("id", "=", id)
          .where("user_id", "=", userId)
          .returning("id")
          .executeTakeFirst()
      : await db
          .insertInto(tabla)
          .values({ ...valores, user_id: userId } as never)
          .returning("id")
          .executeTakeFirst();
    if (!fila) return { ok: false, error: "No existe." };
    refrescar();
    return { ok: true, dato: fila.id };
  } catch (e) {
    return errorGuardar(e);
  }
}

/** Saca una fila de las listas. No borra nada que tenga historia: se archiva (activa = false). */
export async function archivarCatalogo(entidad: Entidad, id: string): Promise<Resultado<null>> {
  if (!esEntidad(entidad)) return { ok: false, error: "No existe." };
  const { id: userId } = await obtenerUsuario();
  try {
    if (entidad === "clientes") {
      // Los clientes no tienen "activa": se borran solo si no tienen ingresos ni cobros.
      const usado = await db
        .selectFrom("movimientos")
        .select("id")
        .where("cliente_id", "=", id)
        .union(db.selectFrom("cobros").select("id").where("cliente_id", "=", id))
        .executeTakeFirst();
      if (usado) return { ok: false, error: "Este cliente tiene cobros o ingresos: no se puede borrar." };
      await db.deleteFrom("clientes").where("id", "=", id).where("user_id", "=", userId).execute();
    } else if (entidad === "fijos") {
      await db.updateTable("gastos_fijos").set({ activo: false }).where("id", "=", id).where("user_id", "=", userId).execute();
    } else {
      await db.updateTable(TABLA[entidad]).set({ activa: false }).where("id", "=", id).where("user_id", "=", userId).execute();
    }
    refrescar();
    return { ok: true, dato: null };
  } catch (e) {
    return aError(e);
  }
}
