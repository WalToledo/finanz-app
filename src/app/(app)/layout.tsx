import { Suspense } from "react";
import { BarraInferior } from "@/components/barra-inferior";
import { obtenerUsuario } from "@/lib/sesion";

// La sesión se lee por request: va dentro de Suspense para que el marco (barra) salga al instante.
async function ConSesion({ children }: { children: React.ReactNode }) {
  await obtenerUsuario();
  return children;
}

function Cargando() {
  return (
    <div aria-busy className="space-y-4 pt-1" aria-label="Cargando">
      <div className="h-4 w-32 rounded bg-muted" />
      <div className="h-12 w-48 rounded bg-muted" />
      <div className="h-40 rounded-[var(--radius-lista)] bg-card" />
    </div>
  );
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="pt-seguro">
      <main className="mx-auto max-w-[430px] px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom,0px))]">
        <Suspense fallback={<Cargando />}>
          <ConSesion>{children}</ConSesion>
        </Suspense>
      </main>
      {/* En rutas con [id] el pathname solo se sabe al pedirla: sin Suspense bloquea el prerender. */}
      <Suspense fallback={null}>
        <BarraInferior />
      </Suspense>
    </div>
  );
}
