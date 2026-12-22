import { EstadoVacio } from "@/components/estado-vacio";
import { GraficoDona, GraficoMeses } from "@/components/graficos";
import { FilaLista, ListaAgrupada } from "@/components/lista-agrupada";
import { Monto } from "@/components/monto";
import { SelectorMes } from "@/components/selector-mes";
import { datosResumen, type DatosResumen } from "@/lib/consultas/resumen";
import { hoyAR, mesDeQuery, moverMes, nombreMes } from "@/lib/fecha";
import type { Moneda } from "@/lib/formato";
import { obtenerUsuario } from "@/lib/sesion";
import { conCarga } from "@/components/esqueleto";

export const metadata = { title: "Resumen · Finanzas" };

const pct = new Intl.NumberFormat("es-AR", { style: "percent", maximumFractionDigits: 0 });

async function ResumenPage({ searchParams }: PageProps<"/resumen">) {
  const [usuario, q] = await Promise.all([obtenerUsuario(), searchParams]);
  const esteMes = hoyAR().slice(0, 7);
  const mes = mesDeQuery(q.mes);
  const d = await datosResumen(usuario.id, mes);
  const url = (m: string) => (m === esteMes ? "/resumen" : `/resumen?mes=${m}`);
  const mesAnterior = nombreMes(moverMes(mes, -1)).split(" ")[0].toLowerCase();

  return (
    <div className="space-y-6">
      <h1 className="titulo text-marca">Resumen</h1>
      <SelectorMes
        mes={mes}
        anterior={url(moverMes(mes, -1))}
        siguiente={mes < esteMes ? url(moverMes(mes, 1)) : undefined}
      />

      {d.totales.length === 0 ? (
        <div className="rounded-[var(--radius-lista)] bg-card">
          <EstadoVacio emoji="📊" texto="No hay movimientos en este mes." accion="Cargar" href="/cargar" />
        </div>
      ) : (
        d.totales.map((t) => <Totales key={t.moneda} t={t} mesAnterior={mesAnterior} />)
      )}

      {d.ahorroUsd !== null && (
        <ListaAgrupada>
          <FilaLista
            icono="💲"
            color="var(--meta)"
            titulo="Ahorro en dólares"
            subtitulo="Cuánto crecieron tus cuentas en US$"
            trailing={
              <Monto
                valor={d.ahorroUsd}
                moneda="USD"
                tono={Number(d.ahorroUsd) >= 0 ? "ingreso" : "gasto"}
                tamano="sm"
              />
            }
            chevron
            href="/meta"
          />
        </ListaAgrupada>
      )}

      {(["ARS", "USD"] as const).map((moneda) => {
        const cats = d.categorias.filter((c) => c.moneda === moneda);
        if (cats.length === 0) return null;
        return (
          <ListaAgrupada key={moneda} titulo={`Gastos por categoría${moneda === "USD" ? " (US$)" : ""}`}>
            <li className="flex justify-center py-4">
              <GraficoDona datos={cats} moneda={moneda} />
            </li>
            {cats.map((c) => (
              <FilaLista
                key={c.categoria_id}
                href={`/movimientos?grupo=gastos${mes === esteMes ? "" : `&mes=${mes}`}`}
                icono={c.icono}
                color={c.color ?? undefined}
                titulo={c.nombre}
                trailing={<Monto valor={c.total ?? "0"} moneda={moneda} tamano="sm" />}
              />
            ))}
          </ListaAgrupada>
        );
      })}

      {d.fuentes.length > 0 && (
        <ListaAgrupada titulo="Ingresos por fuente">
          {d.fuentes.map((f) => (
            <FilaLista
              key={`${f.categoria_id}-${f.moneda}`}
              icono={f.icono}
              color={f.color ?? undefined}
              titulo={f.nombre}
              trailing={<Monto valor={f.total ?? "0"} moneda={f.moneda as Moneda} tono="ingreso" tamano="sm" />}
            />
          ))}
        </ListaAgrupada>
      )}

      {d.evolucion.some((e) => Number(e.gastos_ars) || Number(e.ingresos_ars)) && (
        <section aria-label="Últimos 12 meses">
          <h2 className="etiqueta mb-2 px-4">Últimos 12 meses (en pesos)</h2>
          <div className="rounded-[var(--radius-lista)] bg-card p-3">
            <GraficoMeses
              datos={d.evolucion.map((e) => ({
                etiqueta: nombreMes(e.mes.slice(0, 7), true).slice(0, 1).toUpperCase(),
                gastos: e.gastos_ars,
                ingresos: e.ingresos_ars,
              }))}
            />
            <p className="etiqueta mt-1 flex gap-4 px-2">
              <span>
                <span className="mr-1 inline-block size-2 rounded-full bg-ingreso" />
                Ingresos
              </span>
              <span>
                <span className="mr-1 inline-block size-2 rounded-full bg-gasto" />
                Gastos
              </span>
            </p>
          </div>
        </section>
      )}
    </div>
  );
}

function Totales({ t, mesAnterior }: { t: DatosResumen["totales"][number]; mesAnterior: string }) {
  const moneda = t.moneda as Moneda;
  const resultado = Number(t.resultado ?? 0);
  return (
    <section aria-label={`Totales en ${moneda}`} className="rounded-[var(--radius-lista)] bg-card p-4">
      <div className="grid grid-cols-2 gap-y-3">
        <div>
          <p className="etiqueta">Gastaste</p>
          <Monto valor={t.gastos ?? "0"} moneda={moneda} tono="gasto" tamano="lg" />
          <Variacion v={t.var_gastos} malo="sube" mesAnterior={mesAnterior} />
        </div>
        <div className="text-right">
          <p className="etiqueta">Entró</p>
          <Monto valor={t.ingresos ?? "0"} moneda={moneda} tono="ingreso" tamano="lg" />
          <Variacion v={t.var_ingresos} malo="baja" mesAnterior={mesAnterior} />
        </div>
        <div>
          <p className="etiqueta">Resultado</p>
          <Monto valor={t.resultado ?? "0"} moneda={moneda} tono={resultado >= 0 ? "ingreso" : "gasto"} tamano="md" />
        </div>
        <div className="text-right">
          <p className="etiqueta">Tasa de ahorro</p>
          <p className="text-[17px] font-semibold tabular-nums">
            {t.tasa_ahorro === null ? "—" : pct.format(Number(t.tasa_ahorro))}
          </p>
        </div>
      </div>
    </section>
  );
}

function Variacion({ v, malo, mesAnterior }: { v: string | null; malo: "sube" | "baja"; mesAnterior: string }) {
  if (v === null) return <p className="etiqueta">sin datos de {mesAnterior}</p>;
  const n = Number(v);
  const esMalo = malo === "sube" ? n > 0 : n < 0;
  return (
    <p
      className={`text-[13px] font-medium tabular-nums ${n === 0 ? "text-muted-foreground" : esMalo ? "text-gasto" : "text-ingreso"}`}
    >
      {n > 0 ? "↑" : n < 0 ? "↓" : "="} {pct.format(Math.abs(n))} vs {mesAnterior}
    </p>
  );
}

export default conCarga(ResumenPage);
