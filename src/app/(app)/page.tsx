import { Briefcase, CheckCircle, Handshake, PushPin, Warning } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { Monto, type Tono } from "@/components/monto";
import { iconoMovimiento } from "@/components/icono-tipo";
import { NOMBRE_TIPO, montoVisible } from "@/lib/movimientos";
import { ListaAgrupada, FilaLista } from "@/components/lista-agrupada";
import { EstadoVacio } from "@/components/estado-vacio";
import { Button } from "@/components/ui/button";
import { datosInicio, type DatosInicio } from "@/lib/consultas/inicio";
import { formatearFecha, type Moneda } from "@/lib/formato";
import { obtenerUsuario } from "@/lib/sesion";
import { cargarDatosIniciales } from "./acciones";
import { conCarga } from "@/components/esqueleto";

function hoyLargo() {
  const texto = new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    weekday: "long",
    day: "numeric",
    month: "long",
  })
    .format(new Date())
    .replace(",", "");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

async function InicioPage() {
  const usuario = await obtenerUsuario();
  const d = await datosInicio(usuario.id);
  const nombre = usuario.name?.split(" ")[0];

  return (
    <div className="space-y-8">
      <header>
        <p className="etiqueta">{hoyLargo()}</p>
        <h1 className="titulo mt-0.5 text-marca">{nombre ? `Hola, ${nombre}` : "Hola"}</h1>
      </header>

      {d.cuentas.length === 0 ? <SinDatos /> : <Contenido d={d} />}
    </div>
  );
}

function SinDatos() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--radius-lista)] bg-card px-6 py-6 text-center">
      <p className="cuerpo text-muted-foreground">Todavía no tenés cuentas cargadas.</p>
      <form action={cargarDatosIniciales}>
        <Button type="submit" className="presionable h-11 rounded-[var(--radius-boton)] px-5 text-[15px]">
          Cargar mis datos iniciales
        </Button>
      </form>
    </div>
  );
}

function Contenido({ d }: { d: DatosInicio }) {
  const ars = d.totales.find((t) => t.moneda === "ARS");
  const usd = d.totales.find((t) => t.moneda === "USD");

  return (
    <>
      <section aria-label="Tu plata" className="-mt-4 space-y-4">
        <div>
          <div className="flex items-baseline justify-between">
            <p className="etiqueta">Tu plata</p>
            <Link href="/saldos" className="text-[13px] font-medium text-primary">
              Actualizar
            </Link>
          </div>
          <Monto valor={ars?.total ?? "0"} moneda="ARS" tamano="hero" className="mt-1" />
          {usd && (
            <div className="mt-1">
              <Monto valor={usd.total} moneda="USD" tamano="lg" className="text-muted-foreground" />
            </div>
          )}
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
          {d.cuentas.map((c) => (
            <div key={c.cuenta_id} className="shrink-0 rounded-[var(--radius-boton)] bg-card px-3.5 py-2.5">
              <p className="etiqueta">{c.nombre}</p>
              <Monto valor={c.saldo ?? "0"} moneda={c.moneda as Moneda} tamano="sm" />
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-2 flex items-baseline justify-between px-4">
          <h2 className="etiqueta">Este mes</h2>
          <Link href="/resumen" className="text-[13px] font-medium text-primary">
            Ver resumen
          </Link>
        </div>
        <ListaAgrupada>
          {d.mes.length === 0 ? (
            <li>
              <EstadoVacio emoji="🌱" texto="Todavía no cargaste nada este mes." accion="Cargar" href="/cargar" />
            </li>
          ) : (
            <>
              {d.mes.map((m) => (
                <li key={m.moneda} className="px-4 pt-3 pb-2">
                  <div className="flex items-baseline justify-between">
                    <span className="etiqueta">Gastaste</span>
                    <span className="etiqueta">Entró</span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <Monto valor={m.gastos ?? "0"} moneda={m.moneda as Moneda} tono="gasto" tamano="lg" />
                    <Monto valor={m.ingresos ?? "0"} moneda={m.moneda as Moneda} tono="ingreso" tamano="md" />
                  </div>
                </li>
              ))}
              {d.categorias.map((c) => (
                <FilaLista
                  key={c.categoria_id}
                  icono={c.icono}
                  titulo={c.nombre}
                  subtitulo={
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full"
                        style={{
                          width: `${c.pct}%`,
                          background: "var(--primary)",
                        }}
                      />
                    </span>
                  }
                  trailing={<Monto valor={c.total ?? "0"} moneda="ARS" tamano="sm" />}
                />
              ))}
            </>
          )}
        </ListaAgrupada>
      </section>

      {d.meta && <Meta meta={d.meta} />}

      <ListaAgrupada>
        <FilaLista
          href="/personas"
          icono={<Handshake size={22} />}
          titulo="Te deben"
          trailing={<Montos filas={d.teDeben} tono="ingreso" />}
          chevron
        />
        <FilaLista
          href="/freelance"
          icono={<Briefcase size={22} />}
          titulo="Por cobrar"
          trailing={<Montos filas={d.porCobrar} tono="freelance" />}
          chevron
        />
        <FilaLista
          href="/fijos"
          icono={<PushPin size={22} />}
          titulo="Fijos pendientes"
          trailing={<span className="text-[15px] font-medium tabular-nums">{d.fijosPendientes}</span>}
          chevron
        />
      </ListaAgrupada>

      <section>
        <div className="mb-2 flex items-baseline justify-between px-4">
          <h2 className="etiqueta">Últimos movimientos</h2>
          <Link href="/movimientos" className="text-[13px] font-medium text-primary">
            Ver todos
          </Link>
        </div>
        {d.ultimos.length === 0 ? (
          <div className="rounded-[var(--radius-lista)] bg-card">
            <EstadoVacio texto="Acá vas a ver lo último que cargues." accion="Cargar" href="/cargar" />
          </div>
        ) : (
          <ListaAgrupada>
            {d.ultimos.map((m) => {
              const { valor, tono } = montoVisible(m.tipo, m.monto);
              return (
                <FilaLista
                  key={m.id}
                  href={`/movimientos/${m.id}`}
                  icono={iconoMovimiento(m)}
                  titulo={m.detalle ?? m.categoria ?? NOMBRE_TIPO[m.tipo] ?? m.tipo}
                  subtitulo={[m.cuenta, formatearFecha(m.fecha)].filter(Boolean).join(" · ")}
                  trailing={<Monto valor={valor} moneda={m.moneda} tono={tono} tamano="sm" />}
                />
              );
            })}
          </ListaAgrupada>
        )}
      </section>
    </>
  );
}

function Meta({ meta }: { meta: NonNullable<DatosInicio["meta"]> }) {
  const moneda = (meta.moneda ?? "USD") as Moneda;
  const pct = Math.round(Number(meta.progreso ?? 0) * 1000) / 10;
  return (
    <section aria-label="Meta" className="space-y-2">
      <div className="flex items-baseline justify-between px-1">
        <h2 className="titulo">Meta</h2>
        {meta.fecha_limite && <span className="etiqueta">{formatearFecha(meta.fecha_limite)}</span>}
      </div>
      <Link
        href="/meta"
        className="block rounded-[var(--radius-lista)] bg-card p-4 transition-colors active:bg-muted/70"
      >
        <div className="flex items-baseline gap-1.5">
          <Monto valor={meta.ahorrado ?? "0"} moneda={moneda} tamano="lg" />
          <span className="etiqueta">
            de <Monto valor={meta.objetivo ?? "0"} moneda={moneda} tamano="sm" className="text-muted-foreground" />
          </span>
        </div>
        <div
          className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progreso de la meta"
        >
          <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(pct, 1)}%` }} />
        </div>
        <p className="mt-2.5 text-[15px]">
          {meta.en_ritmo ? <CheckCircle aria-hidden size={18} className="mr-1 inline align-[-0.2em]" /> : <Warning aria-hidden size={18} className="mr-1 inline align-[-0.2em] text-pendiente" />}{meta.en_ritmo ? "Vas en ritmo" : "Atrasado"}
          {meta.necesario_mensual && (
            <span className="text-muted-foreground">
              {" · necesitás "}
              <Monto valor={meta.necesario_mensual} moneda={moneda} tamano="sm" /> por mes
            </span>
          )}
        </p>
      </Link>
    </section>
  );
}

function Montos({ filas, tono }: { filas: { moneda: Moneda | null; total: string }[]; tono: Tono }) {
  if (filas.length === 0)
    return <Monto valor="0" moneda="ARS" tono="neutro" tamano="sm" className="text-muted-foreground" />;
  return (
    <span className="flex flex-col items-end">
      {filas.map((f) => (
        <Monto key={f.moneda} valor={f.total} moneda={f.moneda ?? "ARS"} tono={tono} tamano="sm" />
      ))}
    </span>
  );
}

export default conCarga(InicioPage);
