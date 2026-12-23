import { CheckCircle, Warning } from "@phosphor-icons/react/ssr";
import { EstadoVacio } from "@/components/estado-vacio";
import { GraficoMeta } from "@/components/graficos";
import { FilaLista, ListaAgrupada } from "@/components/lista-agrupada";
import { Monto } from "@/components/monto";
import { datosMeta } from "@/lib/consultas/resumen";
import { nombreMes } from "@/lib/fecha";
import { formatearFecha, type Moneda } from "@/lib/formato";
import { obtenerUsuario } from "@/lib/sesion";
import { conCarga } from "@/components/esqueleto";

export const metadata = { title: "Meta · Finanzas" };

async function MetaPage() {
  const usuario = await obtenerUsuario();
  const { meta, serie } = await datosMeta(usuario.id);

  if (!meta) {
    return (
      <div className="space-y-6">
        <h1 className="titulo text-marca">Meta</h1>
        <div className="rounded-[var(--radius-lista)] bg-card">
          <EstadoVacio texto="No tenés una meta activa." accion="Crear una meta" href="/ajustes/meta" />
        </div>
      </div>
    );
  }

  const moneda = (meta.moneda ?? "USD") as Moneda;
  const pct = Math.round(Number(meta.progreso ?? 0) * 1000) / 10;
  const m = (v: string | null, tono?: "meta" | "ingreso" | "gasto") => (
    <Monto valor={v ?? "0"} moneda={moneda} tamano="sm" tono={tono} />
  );

  return (
    <div className="space-y-6">
      <header>
        <p className="etiqueta">{meta.nombre}</p>
        <h1 className="titulo text-marca">Meta</h1>
      </header>

      <section aria-label="Progreso" className="rounded-[var(--radius-lista)] bg-card p-4">
        <div className="flex items-baseline gap-1.5">
          <Monto valor={meta.ahorrado ?? "0"} moneda={moneda} tono="meta" tamano="lg" />
          <span className="etiqueta">
            de <Monto valor={meta.objetivo ?? "0"} moneda={moneda} tamano="sm" className="text-muted-foreground" />
          </span>
          <span className="ml-auto text-[15px] font-semibold tabular-nums">
            {pct.toLocaleString("es-AR")} %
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
        <p className="mt-2.5 text-[15px]">{meta.en_ritmo ? <CheckCircle aria-hidden size={18} className="mr-1 inline align-[-0.2em]" /> : <Warning aria-hidden size={18} className="mr-1 inline align-[-0.2em] text-pendiente" />}{meta.en_ritmo ? "Vas en ritmo" : "Atrasado"}</p>
      </section>

      {serie.length > 1 && (
        <section aria-label="Proyección">
          <h2 className="etiqueta mb-2 px-4">Proyección</h2>
          <div className="rounded-[var(--radius-lista)] bg-card p-3">
            <GraficoMeta
              objetivo={meta.objetivo ?? "0"}
              moneda={moneda}
              datos={serie.map((s) => ({ ...s, etiqueta: nombreMes(s.mes.slice(0, 7), true) }))}
            />
            <p className="etiqueta mt-1 flex flex-wrap gap-x-4 px-2">
              <span>
                <span className="mr-1 inline-block size-2 rounded-full bg-primary" />
                Real
              </span>
              <span>
                <span className="mr-1 inline-block size-2 rounded-full bg-muted-foreground" />
                Con tu plan
              </span>
              {meta.ritmo_real !== null && (
                <span>
                  <span className="mr-1 inline-block size-2 rounded-full bg-pendiente" />A tu ritmo
                </span>
              )}
            </p>
          </div>
        </section>
      )}

      <ListaAgrupada titulo="Números">
        <FilaLista titulo="Te falta" trailing={m(meta.falta)} />
        <FilaLista
          titulo="Fecha límite"
          trailing={
            <span className="text-[15px] font-medium">
              {meta.fecha_limite ? formatearFecha(meta.fecha_limite) : "—"}
            </span>
          }
        />
        <FilaLista
          titulo="Meses que quedan"
          trailing={<span className="text-[15px] font-medium tabular-nums">{meta.meses_restantes}</span>}
        />
        <FilaLista
          titulo="Necesitás por mes"
          trailing={meta.necesario_mensual ? m(meta.necesario_mensual) : <span className="etiqueta">—</span>}
        />
        <FilaLista
          titulo="Tu plan por mes"
          trailing={meta.ahorro_planeado ? m(meta.ahorro_planeado) : <span className="etiqueta">—</span>}
        />
        <FilaLista
          titulo="Con tu plan llegás a"
          subtitulo={meta.fecha_limite ? `al ${formatearFecha(meta.fecha_limite)}` : undefined}
          trailing={m(
            meta.proyeccion_plan,
            Number(meta.proyeccion_plan) >= Number(meta.objetivo) ? "ingreso" : "gasto",
          )}
        />
        <FilaLista
          titulo="Tu ritmo real"
          subtitulo="Promedio de los últimos 3 meses"
          trailing={meta.ritmo_real === null ? <span className="etiqueta">Falta historia</span> : m(meta.ritmo_real)}
        />
        <FilaLista
          titulo="A ese ritmo llegás en"
          trailing={
            <span className="text-[15px] font-medium">
              {meta.fecha_estimada
                ? nombreMes(meta.fecha_estimada.slice(0, 7))
                : meta.ritmo_real === null
                  ? "—"
                  : "No llegás"}
            </span>
          }
        />
      </ListaAgrupada>
    </div>
  );
}

export default conCarga(MetaPage);
