import Link from "next/link";
import { EstadoVacio } from "@/components/estado-vacio";
import { FilaLista, ListaAgrupada } from "@/components/lista-agrupada";
import { Monto } from "@/components/monto";
import { cuentasFiltro, GRUPOS, listarMovimientos, type FilaMovimiento, type Grupo } from "@/lib/consultas/movimientos";
import { SelectorMes } from "@/components/selector-mes";
import { hoyAR, mesDeQuery, moverMes } from "@/lib/fecha";
import { formatearFecha } from "@/lib/formato";
import { ICONO_TIPO, NOMBRE_TIPO, montoVisible } from "@/lib/movimientos";
import { obtenerUsuario } from "@/lib/sesion";
import { cn } from "@/lib/utils";
import { conCarga } from "@/components/esqueleto";

export const metadata = { title: "Movimientos · Finanzas" };

const NOMBRE_GRUPO: Record<Grupo, string> = { gastos: "Gastos", ingresos: "Ingresos", personas: "Personas", cuentas: "Cuentas" };
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function nombreDia(fecha: string, hoy: string) {
  if (fecha === hoy) return "Hoy";
  const [a, m, d] = fecha.split("-").map(Number);
  const texto = new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
    .format(new Date(Date.UTC(a, m - 1, d)))
    .replace(",", "");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

async function MovimientosPage({ searchParams }: PageProps<"/movimientos">) {
  const [usuario, q] = await Promise.all([obtenerUsuario(), searchParams]);
  const hoy = hoyAR();
  const esteMes = hoy.slice(0, 7);
  const mes = mesDeQuery(q.mes);
  const grupoQ = uno(q.grupo);
  const grupo = grupoQ && grupoQ in GRUPOS ? (grupoQ as Grupo) : undefined;
  const cuentas = await cuentasFiltro(usuario.id);
  const cuenta = cuentas.find((c) => c.id === uno(q.cuenta))?.id;
  const movimientos = await listarMovimientos(usuario.id, mes, { cuenta, grupo });

  const url = (cambios: { mes?: string; grupo?: Grupo | null; cuenta?: string | null }) => {
    const p = new URLSearchParams();
    const m = cambios.mes ?? mes;
    const g = cambios.grupo === undefined ? grupo : cambios.grupo;
    const c = cambios.cuenta === undefined ? cuenta : cambios.cuenta;
    if (m !== esteMes) p.set("mes", m);
    if (g) p.set("grupo", g);
    if (c) p.set("cuenta", c);
    const s = p.toString();
    return s ? `/movimientos?${s}` : "/movimientos";
  };

  const porDia = new Map<string, FilaMovimiento[]>();
  for (const m of movimientos) porDia.set(m.fecha, [...(porDia.get(m.fecha) ?? []), m]);

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between">
        <h1 className="titulo text-marca">Movimientos</h1>
      </header>

      <SelectorMes
        mes={mes}
        anterior={url({ mes: moverMes(mes, -1) })}
        siguiente={mes < esteMes ? url({ mes: moverMes(mes, 1) }) : undefined}
      />

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        <Filtro href={url({ grupo: null, cuenta: null })} activo={!grupo && !cuenta}>
          Todos
        </Filtro>
        {(Object.keys(GRUPOS) as Grupo[]).map((g) => (
          <Filtro key={g} href={url({ grupo: grupo === g ? null : g })} activo={grupo === g}>
            {NOMBRE_GRUPO[g]}
          </Filtro>
        ))}
        {cuentas.map((c) => (
          <Filtro key={c.id} href={url({ cuenta: cuenta === c.id ? null : c.id })} activo={cuenta === c.id}>
            {c.icono} {c.nombre}
          </Filtro>
        ))}
      </div>

      {movimientos.length === 0 ? (
        <div className="rounded-[var(--radius-lista)] bg-card">
          <EstadoVacio emoji="🧾" texto="No hay movimientos acá." accion="Cargar" href="/cargar" />
        </div>
      ) : (
        [...porDia].map(([fecha, filas]) => (
          <ListaAgrupada key={fecha} titulo={nombreDia(fecha, hoy)}>
            {filas.map((m) => {
              const { valor, tono } = montoVisible(m.tipo, m.monto);
              const sub =
                m.tipo === "transferencia"
                  ? `${m.cuenta} → ${m.destino}`
                  : [m.personas, m.cuenta].filter(Boolean).join(" · ") || formatearFecha(m.fecha);
              return (
                <FilaLista
                  key={m.id}
                  href={`/movimientos/${m.id}`}
                  icono={m.icono ?? ICONO_TIPO[m.tipo] ?? "•"}
                  color={m.color ?? undefined}
                  titulo={m.detalle ?? m.categoria ?? NOMBRE_TIPO[m.tipo] ?? m.tipo}
                  subtitulo={sub}
                  trailing={<Monto valor={valor} moneda={m.moneda} tono={tono} tamano="sm" />}
                />
              );
            })}
          </ListaAgrupada>
        ))
      )}
    </div>
  );
}

function Filtro({ href, activo, children }: { href: string; activo: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={activo ? "true" : undefined}
      className={cn(
        "presionable inline-flex h-9 shrink-0 items-center gap-1 rounded-full border px-3.5 text-[14px] font-medium",
        activo ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
      )}
    >
      {children}
    </Link>
  );
}

export default conCarga(MovimientosPage);
