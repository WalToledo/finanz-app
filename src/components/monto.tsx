import { cn } from "@/lib/utils";
import { formatearMonto, partesMonto, type Moneda } from "@/lib/formato";

export type Tono = "neutro" | "ingreso" | "gasto" | "pendiente" | "freelance" | "meta" | "fijo";
type Tamano = "hero" | "lg" | "md" | "sm";

const tonos: Record<Tono, string> = {
  neutro: "text-foreground",
  ingreso: "text-ingreso",
  gasto: "text-gasto",
  pendiente: "text-pendiente",
  freelance: "text-freelance",
  meta: "text-meta",
  fijo: "text-fijo",
};

const tamanos: Record<Tamano, string> = {
  hero: "monto-hero",
  lg: "monto-lg",
  md: "text-[17px] font-semibold tracking-[-0.01em]",
  sm: "text-[15px] font-medium",
};

export function Monto({
  valor,
  moneda,
  tono = "neutro",
  tamano = "md",
  className,
}: {
  valor: number | string;
  moneda: Moneda;
  tono?: Tono;
  tamano?: Tamano;
  className?: string;
}) {
  const { signo, prefijo, entero, decimales } = partesMonto(valor, moneda);
  return (
    <span
      className={cn("inline-flex items-baseline whitespace-nowrap tabular-nums", tamanos[tamano], tonos[tono], className)}
      aria-label={formatearMonto(valor, moneda)}
    >
      <span aria-hidden className="mr-[0.18em] self-start pt-[0.12em] text-[max(0.55em,11px)] font-normal tracking-normal opacity-60">
        {signo}
        {prefijo}
      </span>
      <span aria-hidden>{entero}</span>
      {decimales && (
        <span aria-hidden className="text-[max(0.6em,11px)] font-medium opacity-70">
          ,{decimales}
        </span>
      )}
    </span>
  );
}
