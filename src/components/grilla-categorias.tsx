"use client";

import { cn } from "@/lib/utils";

export type CategoriaVista = { id: string; nombre: string; icono: string; color: string };

export function GrillaCategorias({
  categorias,
  valor,
  onCambio,
}: {
  categorias: CategoriaVista[];
  valor: string | null;
  onCambio: (id: string) => void;
}) {
  return (
    <div role="group" aria-label="Categoría" className="grid grid-cols-4 gap-x-2 gap-y-3">
      {categorias.map((c) => {
        const activa = c.id === valor;
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={activa}
            onClick={() => onCambio(c.id)}
            className="flex min-h-11 flex-col items-center gap-1.5 rounded-[var(--radius-boton)] py-1"
          >
            <span
              aria-hidden
              className={cn(
                "grid size-13 place-items-center rounded-full text-2xl ring-offset-2 ring-offset-background",
                activa && "ring-2",
              )}
              style={{
                background: `color-mix(in srgb, ${c.color} ${activa ? 28 : 15}%, transparent)`,
                ["--tw-ring-color" as string]: c.color,
              }}
            >
              {c.icono}
            </span>
            <span className={cn("line-clamp-2 text-center text-[12px] leading-tight", activa ? "font-semibold" : "text-muted-foreground")}>
              {c.nombre}
            </span>
          </button>
        );
      })}
    </div>
  );
}
