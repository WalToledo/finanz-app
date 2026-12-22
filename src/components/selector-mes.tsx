import Link from "next/link";
import { CaretLeft, CaretRight } from "@phosphor-icons/react/ssr";
import { nombreMes } from "@/lib/fecha";

/** ‹ Diciembre de 2026 › — sin flecha a la derecha si no hay mes siguiente. */
export function SelectorMes({ mes, anterior, siguiente }: { mes: string; anterior: string; siguiente?: string }) {
  return (
    <nav aria-label="Mes" className="flex items-center justify-between rounded-[var(--radius-boton)] bg-card px-1">
      <Link href={anterior} aria-label="Mes anterior" className="presionable grid size-11 place-items-center text-primary">
        <CaretLeft className="size-5" />
      </Link>
      <span className="text-[15px] font-medium">{nombreMes(mes)}</span>
      {siguiente ? (
        <Link href={siguiente} aria-label="Mes siguiente" className="presionable grid size-11 place-items-center text-primary">
          <CaretRight className="size-5" />
        </Link>
      ) : (
        <span className="size-11" />
      )}
    </nav>
  );
}
