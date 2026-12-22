import { Emoji } from "@/components/emoji";
import { FilaLista, ListaAgrupada } from "@/components/lista-agrupada";
import { BotonSalir } from "./boton-salir";
import { Notificaciones } from "./notificaciones";

export const metadata = { title: "Menú · Finanzas" };

export default function AjustesPage() {
  return (
    <div className="space-y-6">
      <h1 className="titulo text-marca">Menú</h1>
      <ListaAgrupada>
        <FilaLista href="/resumen" icono="📊" color="var(--marca)" titulo="Resumen" subtitulo="El mes, por categoría y los últimos 12" chevron />
        <FilaLista href="/meta" icono="🎯" color="var(--meta)" titulo="Meta" subtitulo="Progreso y proyección" chevron />
        <FilaLista href="/freelance" icono="🧑‍💻" color="var(--freelance)" titulo="Freelance" subtitulo="Cobros pendientes y clientes" chevron />
        <FilaLista href="/fijos" icono="📌" color="var(--fijo)" titulo="Gastos fijos" subtitulo="Qué falta pagar este mes" chevron />
        <FilaLista href="/personas" icono="🤝" color="var(--ingreso)" titulo="Personas" subtitulo="Quién te debe y a quién le debés" chevron />
      </ListaAgrupada>

      <ListaAgrupada titulo="Ajustes">
        <FilaLista href="/ajustes/cuentas" icono="🏦" titulo="Cuentas" chevron />
        <FilaLista href="/ajustes/categorias" icono="🏷️" titulo="Categorías" chevron />
        <FilaLista href="/ajustes/personas" icono="🙂" titulo="Personas" chevron />
        <FilaLista href="/ajustes/clientes" icono="🧑‍💻" titulo="Clientes" chevron />
        <FilaLista href="/ajustes/fijos" icono="📌" titulo="Gastos fijos" chevron />
        <FilaLista href="/ajustes/meta" icono="🎯" titulo="Meta de ahorro" chevron />
      </ListaAgrupada>

      <Notificaciones />

      <ListaAgrupada titulo="Backup">
        {/* Links comunes (no <Link>): son descargas, no páginas. */}
        <li>
          <a href="/api/exportar?que=movimientos" download className="flex min-h-11 items-center gap-3 px-4 py-2.5 text-[15px] font-medium text-primary">
            <Emoji e="⬇️" tamano={18} /> Bajar movimientos (CSV)
          </a>
        </li>
        <li className="border-t border-border">
          <a href="/api/exportar?que=cobros" download className="flex min-h-11 items-center gap-3 px-4 py-2.5 text-[15px] font-medium text-primary">
            <Emoji e="⬇️" tamano={18} /> Bajar cobros freelance (CSV)
          </a>
        </li>
      </ListaAgrupada>

      <BotonSalir />
    </div>
  );
}
