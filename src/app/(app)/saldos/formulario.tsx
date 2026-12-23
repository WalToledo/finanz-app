"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Camera } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { formatearMonto, type Moneda } from "@/lib/formato";
import { achicar } from "@/lib/imagen";
import { diferenciaSaldo } from "@/lib/saldos";
import { aDecimal, deCentavos } from "@/lib/validaciones";
import { cn } from "@/lib/utils";
import { actualizarSaldos, leerSaldoDeCaptura } from "./acciones";

type Cuenta = { id: string; nombre: string; moneda: Moneda; saldo: string };
const MAX_BYTES = 900 * 1024;

export function FormularioSaldos({ cuentas, puedeLeer }: { cuentas: Cuenta[]; puedeLeer: boolean }) {
  const router = useRouter();
  const [valores, setValores] = useState<Record<string, string>>({});
  const [leyendo, setLeyendo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const refs = useRef<Record<string, HTMLInputElement | null>>({});

  const cambios = cuentas.flatMap((c) => {
    const dif = diferenciaSaldo(c.saldo, valores[c.id] ?? "");
    return dif === null ? [] : [{ c, dif }];
  });

  async function leerCaptura(archivo: File | undefined) {
    if (!archivo || leyendo) return;
    setLeyendo(true);
    try {
      const imagen = await achicar(archivo).catch(() => null);
      if (!imagen || imagen.size > MAX_BYTES) return void toast.error("No pude abrir esa imagen.");
      const form = new FormData();
      form.set("imagen", new File([imagen], "captura.jpg", { type: "image/jpeg" }));
      const r = await leerSaldoDeCaptura(form);
      if (!r.ok) return void toast.error(r.error);
      setValores((v) => ({ ...v, [r.dato.cuenta_id]: String(r.dato.saldo).replace(".", ",") }));
      refs.current[r.dato.cuenta_id]?.scrollIntoView({ block: "center", behavior: "smooth" });
    } finally {
      setLeyendo(false);
    }
  }

  async function guardar() {
    if (guardando || cambios.length === 0) return;
    setGuardando(true);
    const r = await actualizarSaldos(cambios.map(({ c }) => ({ cuenta_id: c.id, contado: aDecimal(valores[c.id].trim()) })));
    if (!r.ok) {
      setGuardando(false);
      return void toast.error(r.error);
    }
    toast("Saldos actualizados");
    router.push("/");
  }

  return (
    <>
      {puedeLeer && (
        <label className={cn("presionable flex h-12 cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-boton)] border border-border bg-card text-[15px] font-medium", leyendo && "opacity-50")}>
          <Camera aria-hidden className="size-5" />
          {leyendo ? "Leyendo…" : "Leer de una captura"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={leyendo}
            onChange={(e) => {
              void leerCaptura(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      )}

      <ul className="overflow-hidden rounded-[var(--radius-lista)] bg-card">
        {cuentas.map((c, i) => {
          const dif = cambios.find((x) => x.c.id === c.id)?.dif;
          return (
            <li key={c.id} className={cn("flex min-h-16 items-center gap-3 px-4 py-2.5", i > 0 && "border-t border-border")}>
              <label htmlFor={`saldo-${c.id}`} className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{c.nombre}</span>
                <span className="etiqueta block text-muted-foreground">Ahora: {formatearMonto(c.saldo, c.moneda)}</span>
              </label>
              <div className="w-36 shrink-0 text-right">
                <div className="flex h-11 items-center gap-1 rounded-[var(--radius-boton)] border border-border px-3 focus-within:border-primary">
                  <span aria-hidden className="text-muted-foreground">{c.moneda === "USD" ? "US$" : "$"}</span>
                  <input
                    id={`saldo-${c.id}`}
                    ref={(el) => void (refs.current[c.id] = el)}
                    inputMode="decimal"
                    enterKeyHint="done"
                    autoComplete="off"
                    placeholder={formatearMonto(c.saldo, c.moneda).replace(/^(US)?\$ /, "").replace(/,\d+$/, "")}
                    value={valores[c.id] ?? ""}
                    // Solo dígitos y una coma decimal, como se escribe en Argentina
                    onChange={(e) => setValores({ ...valores, [c.id]: e.target.value.replace(/\./g, ",").replace(/[^\d,]/g, "").replace(/(,.*?),/g, "$1") })}
                    className="min-w-0 flex-1 bg-transparent text-right text-base tabular-nums caret-primary outline-none placeholder:text-muted-foreground/50"
                  />
                </div>
                {dif !== undefined && (
                  <span className={cn("mt-0.5 block text-[13px] font-medium tabular-nums", dif > 0 ? "text-ingreso" : "text-gasto")}>
                    {dif > 0 ? "+" : "−"} {formatearMonto(deCentavos(Math.abs(dif)), c.moneda)}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="material pb-seguro fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-[var(--barra)] backdrop-blur-xl">
        <div className="mx-auto max-w-[430px] px-4 py-3">
          <Button onClick={guardar} disabled={guardando || cambios.length === 0} className="h-12 w-full rounded-[var(--radius-boton)] text-base">
            {guardando ? "Guardando…" : `Actualizar (${cambios.length})`}
          </Button>
        </div>
      </div>
    </>
  );
}
