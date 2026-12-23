import { AddressBook, ArrowsClockwise, Bank, Briefcase, ChartPieSlice, DownloadSimple, PushPin, Tag, Target, User, UsersThree } from "@phosphor-icons/react/ssr";
import { FilaLista, ListaAgrupada } from "@/components/lista-agrupada";
import { BotonSalir } from "./boton-salir";
import { Notificaciones } from "./notificaciones";

export const metadata = { title: "Menú · Finanzas" };

export default function AjustesPage() {
  return (
    <div className="space-y-6">
      <h1 className="titulo text-marca">Menú</h1>
      <ListaAgrupada>
        <FilaLista href="/saldos" icono={<ArrowsClockwise size={22} />} titulo="Actualizar saldos" subtitulo="Decile cuánto tenés ahora en cada cuenta" chevron />
        <FilaLista href="/resumen" icono={<ChartPieSlice size={22} />} titulo="Resumen" subtitulo="El mes, por categoría y los últimos 12" chevron />
        <FilaLista href="/meta" icono={<Target size={22} />} titulo="Meta" subtitulo="Progreso y proyección" chevron />
        <FilaLista href="/freelance" icono={<Briefcase size={22} />} titulo="Freelance" subtitulo="Cobros pendientes y clientes" chevron />
        <FilaLista href="/fijos" icono={<PushPin size={22} />} titulo="Gastos fijos" subtitulo="Qué falta pagar este mes" chevron />
        <FilaLista href="/personas" icono={<UsersThree size={22} />} titulo="Personas" subtitulo="Quién te debe y a quién le debés" chevron />
      </ListaAgrupada>

      <ListaAgrupada titulo="Ajustes">
        <FilaLista href="/ajustes/cuentas" icono={<Bank size={22} />} titulo="Cuentas" chevron />
        <FilaLista href="/ajustes/categorias" icono={<Tag size={22} />} titulo="Categorías" chevron />
        <FilaLista href="/ajustes/personas" icono={<User size={22} />} titulo="Personas" chevron />
        <FilaLista href="/ajustes/clientes" icono={<AddressBook size={22} />} titulo="Clientes" chevron />
        <FilaLista href="/ajustes/fijos" icono={<PushPin size={22} />} titulo="Gastos fijos" chevron />
        <FilaLista href="/ajustes/meta" icono={<Target size={22} />} titulo="Meta de ahorro" chevron />
      </ListaAgrupada>

      <Notificaciones />

      <ListaAgrupada titulo="Backup">
        {/* Links comunes (no <Link>): son descargas, no páginas. */}
        <li>
          <a href="/api/exportar?que=movimientos" download className="flex min-h-11 items-center gap-3 px-4 py-2.5 text-[15px] font-medium text-primary">
            <DownloadSimple aria-hidden size={20} /> Bajar movimientos (CSV)
          </a>
        </li>
        <li className="border-t border-border">
          <a href="/api/exportar?que=cobros" download className="flex min-h-11 items-center gap-3 px-4 py-2.5 text-[15px] font-medium text-primary">
            <DownloadSimple aria-hidden size={20} /> Bajar cobros freelance (CSV)
          </a>
        </li>
      </ListaAgrupada>

      <BotonSalir />
    </div>
  );
}
