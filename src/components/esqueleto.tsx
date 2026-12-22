import { Suspense } from "react";

/** Placeholder mientras llegan la sesión y los datos. */
export function Esqueleto() {
  return (
    <div aria-busy="true" aria-label="Cargando" className="animate-pulse space-y-4 pt-1">
      <div className="h-7 w-40 rounded-lg bg-muted" />
      <div className="h-12 w-56 rounded-lg bg-muted" />
      <div className="h-32 rounded-[var(--radius-lista)] bg-card" />
      <div className="h-24 rounded-[var(--radius-lista)] bg-card" />
    </div>
  );
}

/**
 * Envuelve una página que lee sesión o base en su propio Suspense: así la navegación es instantánea
 * (Next 16, cacheComponents) y muestra el esqueleto mientras carga.
 */
export function conCarga<P extends object>(Pagina: (props: P) => Promise<React.ReactNode>) {
  return function PaginaConCarga(props: P) {
    return (
      <Suspense fallback={<Esqueleto />}>
        <Pagina {...props} />
      </Suspense>
    );
  };
}
