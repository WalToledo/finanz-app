"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FilaLista, ListaAgrupada } from "@/components/lista-agrupada";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { aDecimal, type Entidad } from "@/lib/validaciones";
import { archivarCatalogo, guardarCatalogo } from "../acciones";

export type Campo = {
  nombre: string;
  etiqueta: string;
  tipo: "texto" | "emoji" | "color" | "monto" | "numero" | "fecha" | "opciones";
  opciones?: { valor: string; texto: string }[];
  /** Moneda de una cuenta, tipo de una categoría: no se cambian después. */
  soloAlCrear?: boolean;
  opcional?: boolean;
};

export type Fila = { id: string; titulo: string; subtitulo?: string; icono?: string; color?: string; valores: Record<string, string> };

const claseInput =
  "h-12 w-full rounded-[var(--radius-boton)] border border-border bg-card px-4 text-base outline-none focus:border-primary disabled:opacity-60";

export function Abm({
  entidad,
  filas,
  campos,
  nuevo,
  textoArchivar,
}: {
  entidad: Entidad;
  filas: Fila[];
  campos: Campo[];
  /** Texto del botón para crear; sin él no se puede crear (la meta, si ya hay una). */
  nuevo?: string;
  textoArchivar: string;
}) {
  const router = useRouter();
  const [editando, setEditando] = useState<{ id: string | null; valores: Record<string, string> } | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!editando) return;
    const datos: Record<string, string> = {};
    for (const c of campos) {
      const v = (editando.valores[c.nombre] ?? "").trim();
      datos[c.nombre] = c.tipo === "monto" ? aDecimal(v) : v;
    }
    setGuardando(true);
    const r = await guardarCatalogo(entidad, editando.id, datos);
    setGuardando(false);
    if (!r.ok) return void toast.error(r.error);
    toast("Guardado ✅");
    setEditando(null);
    router.refresh();
  }

  async function archivar() {
    if (!editando?.id || !confirm(`¿${textoArchivar}?`)) return;
    const r = await archivarCatalogo(entidad, editando.id);
    if (!r.ok) return void toast.error(r.error);
    toast("Listo.");
    setEditando(null);
    router.refresh();
  }

  const cambiar = (nombre: string, valor: string) =>
    setEditando((e) => (e ? { ...e, valores: { ...e.valores, [nombre]: valor } } : e));

  return (
    <>
      {nuevo && (
        <Button className="h-12 w-full rounded-[var(--radius-boton)] text-base" onClick={() => setEditando({ id: null, valores: {} })}>
          {nuevo}
        </Button>
      )}

      {filas.length > 0 && (
        <ListaAgrupada>
          {filas.map((f) => (
            <FilaLista
              key={f.id}
              icono={f.icono}
              color={f.color}
              titulo={f.titulo}
              subtitulo={f.subtitulo}
              onClick={() => setEditando({ id: f.id, valores: f.valores })}
              chevron
            />
          ))}
        </ListaAgrupada>
      )}

      <Drawer open={editando !== null} onOpenChange={(abierto) => !abierto && setEditando(null)}>
        <DrawerContent>
          <form onSubmit={guardar} className="mx-auto w-full max-w-[430px] space-y-4 overflow-y-auto px-4 pt-2 pb-4">
            <DrawerTitle className="titulo text-center">{editando?.id ? "Editar" : nuevo?.replace(/^\+\s*/, "")}</DrawerTitle>
            {campos.map((c) => {
              const valor = editando?.valores[c.nombre] ?? "";
              const deshabilitado = c.soloAlCrear && !!editando?.id;
              return (
                <label key={c.nombre} className="block space-y-1.5">
                  <span className="etiqueta">
                    {c.etiqueta}
                    {c.opcional && " (opcional)"}
                    {deshabilitado && " · no se puede cambiar"}
                  </span>
                  {c.tipo === "opciones" ? (
                    <select className={claseInput} value={valor} disabled={deshabilitado} onChange={(e) => cambiar(c.nombre, e.target.value)}>
                      <option value="">{c.opcional ? "Ninguna" : "Elegí…"}</option>
                      {c.opciones?.map((o) => (
                        <option key={o.valor} value={o.valor}>
                          {o.texto}
                        </option>
                      ))}
                    </select>
                  ) : c.tipo === "color" ? (
                    <input type="color" className={`${claseInput} p-1`} value={valor || "#6B7280"} onChange={(e) => cambiar(c.nombre, e.target.value)} />
                  ) : (
                    <input
                      className={claseInput}
                      value={valor}
                      disabled={deshabilitado}
                      onChange={(e) => cambiar(c.nombre, e.target.value)}
                      type={c.tipo === "fecha" ? "date" : "text"}
                      inputMode={c.tipo === "monto" ? "decimal" : c.tipo === "numero" ? "numeric" : undefined}
                      maxLength={c.tipo === "emoji" ? 16 : 60}
                      autoComplete="off"
                    />
                  )}
                </label>
              );
            })}
            <Button type="submit" disabled={guardando} className="h-12 w-full rounded-[var(--radius-boton)] text-base">
              {guardando ? "Guardando…" : "Guardar"}
            </Button>
            {editando?.id && (
              <button type="button" onClick={archivar} className="presionable h-11 w-full text-[15px] font-medium text-gasto">
                {textoArchivar}
              </button>
            )}
          </form>
        </DrawerContent>
      </Drawer>
    </>
  );
}
