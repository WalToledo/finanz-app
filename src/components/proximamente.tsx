import { EstadoVacio } from "@/components/estado-vacio";

/** Pantalla que todavía no está hecha, para que la barra inferior no lleve a un 404. */
export function Proximamente({ titulo, emoji, fase }: { titulo: string; emoji: string; fase: number }) {
  return (
    <>
      <h1 className="titulo text-marca">{titulo}</h1>
      <div className="mt-6 rounded-[var(--radius-lista)] bg-card">
        <EstadoVacio emoji={emoji} texto={`Esto llega en la fase ${fase}.`} accion="Volver al inicio" href="/" />
      </div>
    </>
  );
}
