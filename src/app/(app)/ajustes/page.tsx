import { FilaLista, ListaAgrupada } from "@/components/lista-agrupada";
import { BotonSalir } from "./boton-salir";

export const metadata = { title: "Más · Finanzas" };

export default function AjustesPage() {
  return (
    <div className="space-y-6">
      <h1 className="titulo text-marca">Más</h1>
      <ListaAgrupada>
        <FilaLista href="/freelance" icono="🧑‍💻" color="var(--freelance)" titulo="Freelance" subtitulo="Cobros pendientes y clientes" chevron />
        <FilaLista href="/fijos" icono="📌" color="var(--fijo)" titulo="Gastos fijos" subtitulo="Qué falta pagar este mes" chevron />
        <FilaLista href="/personas" icono="🤝" color="var(--ingreso)" titulo="Personas" subtitulo="Quién te debe y a quién le debés" chevron />
      </ListaAgrupada>
      <p className="etiqueta px-4">Cuentas, categorías, meta y backups llegan en la fase 5.</p>
      <BotonSalir />
    </div>
  );
}
