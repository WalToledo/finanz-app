"use client";

import type { Moneda } from "@/lib/formato";

/** Monto grande con el teclado decimal nativo del iPhone. */
export function CampoMonto({
  moneda,
  valor,
  onCambio,
  autoFocus,
  etiqueta = "Monto",
}: {
  moneda: Moneda;
  valor: string;
  onCambio: (valor: string) => void;
  autoFocus?: boolean;
  etiqueta?: string;
}) {
  return (
    <label className="flex items-baseline justify-center gap-1.5 py-4">
      <span className="sr-only">{etiqueta}</span>
      <span aria-hidden className="monto-lg font-normal text-muted-foreground">
        {moneda === "USD" ? "US$" : "$"}
      </span>
      <input
        inputMode="decimal"
        enterKeyHint="done"
        autoComplete="off"
        autoFocus={autoFocus}
        placeholder="0"
        value={valor}
        // Solo dígitos y una coma decimal, como se escribe en Argentina
        onChange={(e) => onCambio(e.target.value.replace(/\./g, ",").replace(/[^\d,]/g, "").replace(/(,.*?),/g, "$1"))}
        size={Math.max(valor.length, 1)}
        className="monto-hero min-w-[1ch] bg-transparent text-center caret-primary outline-none placeholder:text-muted-foreground/40"
      />
    </label>
  );
}
