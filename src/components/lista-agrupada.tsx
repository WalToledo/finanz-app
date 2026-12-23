import { conEmoji } from "@/components/emoji";
import Link from "next/link";
import { CaretRight } from "@phosphor-icons/react/ssr";
import { cn } from "@/lib/utils";

/** Lista agrupada estilo iOS: un bloque, filas separadas por líneas finas. */
export function ListaAgrupada({
  titulo,
  children,
  className,
}: {
  titulo?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      {titulo && <h2 className="etiqueta mb-2 px-4">{titulo}</h2>}
      <ul className="overflow-hidden rounded-[var(--radius-lista)] bg-card">{children}</ul>
    </section>
  );
}

export function FilaLista({
  icono,
  titulo,
  subtitulo,
  trailing,
  href,
  onClick,
  chevron = false,
  envolver = false,
}: {
  icono?: React.ReactNode;
  titulo: React.ReactNode;
  subtitulo?: React.ReactNode;
  trailing?: React.ReactNode;
  href?: string;
  onClick?: () => void;
  chevron?: boolean;
  envolver?: boolean;
}) {
  const contenido = (
    <>
      {icono && (
        <span aria-hidden className="grid size-6 shrink-0 place-items-center text-muted-foreground">
          {conEmoji(icono, 22)}
        </span>
      )}
      {/* El separador arranca después del ícono, como en iOS */}
      <span className="flex min-h-11 min-w-0 flex-1 items-center gap-3 self-stretch border-b border-border py-2.5 pr-4 group-last/fila:border-b-0">
        <span className="min-w-0 flex-1">
          <span className={cn("block text-[15px] font-medium", !envolver && "truncate")}>{titulo}</span>
          {subtitulo && <span className={cn("etiqueta block", !envolver && "truncate")}>{subtitulo}</span>}
        </span>
        {trailing}
        {chevron && <CaretRight aria-hidden className="size-4 shrink-0 text-muted-foreground/60" />}
      </span>
    </>
  );
  const clase = cn(
    "flex w-full items-center gap-3 pl-4 text-left",
    (href || onClick) && "transition-colors active:bg-muted/70 active:transform-none",
  );
  return (
    <li className="group/fila">
      {href ? (
        <Link href={href} className={clase}>
          {contenido}
        </Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={clase}>
          {contenido}
        </button>
      ) : (
        <div className={clase}>{contenido}</div>
      )}
    </li>
  );
}
