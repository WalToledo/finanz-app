// Esqueleto mientras llegan los datos de la sesión y la base: la navegación es instantánea.
export default function Cargando() {
  return (
    <div aria-busy="true" aria-label="Cargando" className="mx-auto w-full max-w-[430px] animate-pulse px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="h-7 w-40 rounded-lg bg-muted" />
      <div className="mt-6 h-12 w-56 rounded-lg bg-muted" />
      <div className="mt-6 h-32 rounded-2xl bg-card" />
      <div className="mt-4 h-24 rounded-2xl bg-card" />
    </div>
  );
}
