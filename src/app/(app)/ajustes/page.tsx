import { FilaLista, ListaAgrupada } from "@/components/lista-agrupada";
import { BotonSalir } from "./boton-salir";

export const metadata = { title: "Más · Finanzas" };

export default function AjustesPage() {
  return (
    <div className="space-y-6">
      <h1 className="titulo text-marca">Más</h1>
      <ListaAgrupada>
        <FilaLista href="/resumen" icono="📊" color="var(--marca)" titulo="Resumen" subtitulo="El mes, por categoría y los últimos 12" chevron />
        <FilaLista href="/meta" icono="🎯" color="var(--meta)" titulo="Meta" subtitulo="Progreso y proyección" chevron />
        <FilaLista href="/freelance" icono="🧑‍💻" color="var(--freelance)" titulo="Freelance" subtitulo="Cobros pendientes y clientes" chevron />
        <FilaLista href="/fijos" icono="📌" color="var(--fijo)" titulo="Gastos fijos" subtitulo="Qué falta pagar este mes" chevron />
        <FilaLista href="/personas" icono="🤝" color="var(--ingreso)" titulo="Personas" subtitulo="Quién te debe y a quién le debés" chevron />
      </ListaAgrupada>
      <p className="etiqueta px-4">Cuentas, categorías, meta y backups llegan en la fase 5.</p>
      <BotonSalir />
    </div>
  );
}
