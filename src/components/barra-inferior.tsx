"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, List, Plus, Users, Ellipsis } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/", etiqueta: "Inicio", Icono: Home },
  { href: "/movimientos", etiqueta: "Movimientos", Icono: List },
  null,
  { href: "/personas", etiqueta: "Personas", Icono: Users },
  { href: "/ajustes", etiqueta: "Más", Icono: Ellipsis },
] as const;

export function BarraInferior() {
  const ruta = usePathname();
  // En Cargar y al editar un movimiento, el botón Guardar ocupa este lugar, a mano con el pulgar.
  if (ruta === "/cargar" || ruta.startsWith("/movimientos/")) return null;
  return (
    <nav
      aria-label="Principal"
      className="material pb-seguro fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-[var(--barra)] backdrop-blur-xl backdrop-saturate-150"
    >
      <ul className="mx-auto grid h-16 max-w-[430px] grid-cols-5 items-center">
        {items.map((item) =>
          item === null ? (
            <li key="cargar" className="flex justify-center">
              <Link
                href="/cargar"
                aria-label="Cargar"
                className="presionable -mt-5 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_6px_16px_-4px_color-mix(in_srgb,var(--primary)_55%,transparent)]"
              >
                <Plus className="size-7" strokeWidth={2.4} />
              </Link>
            </li>
          ) : (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={ruta === item.href ? "page" : undefined}
                className={cn(
                  "presionable flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-medium",
                  ruta === item.href ? "text-primary" : "text-muted-foreground",
                )}
              >
                <item.Icono aria-hidden className="size-6" strokeWidth={ruta === item.href ? 2.2 : 1.8} />
                {item.etiqueta}
              </Link>
            </li>
          ),
        )}
      </ul>
    </nav>
  );
}
