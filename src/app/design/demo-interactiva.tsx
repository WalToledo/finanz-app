"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Chip } from "@/components/chip";
import { GrillaCategorias, type CategoriaVista } from "@/components/grilla-categorias";
import { CampoMonto } from "@/components/campo-monto";
import { Button } from "@/components/ui/button";

const cuentas = [
  { id: "mp", nombre: "Mercado Pago", icono: "💳" },
  { id: "ars", nombre: "Efectivo ARS", icono: "💵" },
  { id: "usd", nombre: "Efectivo USD", icono: "💲" },
];
const personas = ["Nico", "Beto", "Caro", "Diego", "Eli"];
const categorias: CategoriaVista[] = [
  { id: "1", nombre: "Comida / Súper", icono: "🛒", color: "#16A34A" },
  { id: "2", nombre: "Suscripciones", icono: "🔁", color: "#7C3AED" },
  { id: "3", nombre: "Servicios", icono: "💡", color: "#0369A1" },
  { id: "4", nombre: "Transporte", icono: "🚌", color: "#CA8A04" },
  { id: "5", nombre: "Facultad", icono: "🎓", color: "#2563EB" },
  { id: "6", nombre: "Salidas", icono: "🎉", color: "#DB2777" },
  { id: "7", nombre: "Cena", icono: "🍽️", color: "#EA580C" },
  { id: "8", nombre: "Salud", icono: "🩺", color: "#DC2626" },
  { id: "9", nombre: "Tecnología", icono: "💻", color: "#0F766E" },
  { id: "10", nombre: "Otros", icono: "📦", color: "#6B7280" },
];

export function DemoInteractiva() {
  const [cuenta, setCuenta] = useState("mp");
  const [elegidas, setElegidas] = useState<string[]>(["Nico", "Beto"]);
  const [categoria, setCategoria] = useState<string | null>("1");
  const [monto, setMonto] = useState("12500");

  return (
    <>
      <section className="space-y-3">
        <h2 className="titulo px-1">Chips</h2>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          {cuentas.map((c) => (
            <Chip key={c.id} emoji={c.icono} seleccionado={cuenta === c.id} onClick={() => setCuenta(c.id)}>
              {c.nombre}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {personas.map((p) => (
            <Chip
              key={p}
              seleccionado={elegidas.includes(p)}
              onClick={() => setElegidas((e) => (e.includes(p) ? e.filter((x) => x !== p) : [...e, p]))}
            >
              {p}
            </Chip>
          ))}
          <Chip className="border-dashed text-muted-foreground">+ Nueva</Chip>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="titulo px-1">Categorías</h2>
        <div className="rounded-[var(--radius-lista)] bg-card p-3">
          <GrillaCategorias categorias={categorias} valor={categoria} onCambio={setCategoria} />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="titulo px-1">Monto</h2>
        <div className="rounded-[var(--radius-lista)] bg-card">
          <CampoMonto moneda={cuenta === "usd" ? "USD" : "ARS"} valor={monto} onCambio={setMonto} />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="titulo px-1">Botones</h2>
        <Button
          className="h-12 w-full rounded-[var(--radius-boton)] text-base"
          onClick={() => toast.success("Cargado ✅", { action: { label: "Deshacer", onClick: () => {} } })}
        >
          Guardar
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" className="h-11 rounded-[var(--radius-boton)] text-[15px]">
            Me devolvió
          </Button>
          <Button variant="secondary" className="h-11 rounded-[var(--radius-boton)] text-[15px]">
            Le pagué
          </Button>
        </div>
        <Button variant="destructive" className="h-11 w-full rounded-[var(--radius-boton)] text-[15px]">
          Borrar movimiento
        </Button>
      </section>
    </>
  );
}
