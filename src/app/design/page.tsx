import { notFound } from "next/navigation";
import { Monto, type Tono } from "@/components/monto";
import { ListaAgrupada, FilaLista } from "@/components/lista-agrupada";
import { EstadoVacio } from "@/components/estado-vacio";
import { BarraInferior } from "@/components/barra-inferior";
import { DemoInteractiva } from "./demo-interactiva";

export const metadata = { title: "Design system · Finanzas" };

const paleta: { nombre: string; clase: string; uso: string }[] = [
  { nombre: "Marca", clase: "bg-marca", uso: "Encabezados" },
  { nombre: "Acción", clase: "bg-primary", uso: "Botón principal" },
  { nombre: "Ingreso", clase: "bg-ingreso", uso: "Ingresos, te deben" },
  { nombre: "Gasto", clase: "bg-gasto", uso: "Gastos, debés" },
  { nombre: "Pendiente", clase: "bg-pendiente", uso: "Por cobrar, personas" },
  { nombre: "Freelance", clase: "bg-freelance", uso: "Trabajos" },
  { nombre: "Meta", clase: "bg-meta", uso: "Ahorro" },
  { nombre: "Fijo", clase: "bg-fijo", uso: "Gastos fijos" },
];

const tonos: Tono[] = ["neutro", "ingreso", "gasto", "pendiente", "freelance", "meta", "fijo"];

export default function DesignPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <div className="pt-seguro">
      <main className="mx-auto max-w-[430px] space-y-10 px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom,0px))]">
        {/* Inicio, con datos del seed */}
        <header>
          <p className="etiqueta">Lunes 22 de diciembre</p>
          <h1 className="titulo mt-0.5 text-marca">Hola, Walter</h1>
        </header>

        <section aria-label="Tu plata" className="-mt-4 space-y-4">
          <div>
            <p className="etiqueta">Tu plata</p>
            <Monto valor="87044" moneda="ARS" tamano="hero" className="mt-1" />
            <div className="mt-1">
              <Monto valor="1000" moneda="USD" tamano="lg" className="text-muted-foreground" />
            </div>
          </div>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
            {[
              ["💳", "Mercado Pago", "52000", "ARS"],
              ["💵", "Efectivo ARS", "35000", "ARS"],
              ["💲", "Efectivo USD", "1000", "USD"],
            ].map(([icono, nombre, saldo, moneda]) => (
              <div key={nombre} className="shrink-0 rounded-[var(--radius-boton)] bg-card px-3.5 py-2.5">
                <p className="etiqueta">
                  {icono} {nombre}
                </p>
                <Monto valor={saldo} moneda={moneda as "ARS" | "USD"} tamano="sm" />
              </div>
            ))}
          </div>
        </section>

        <ListaAgrupada titulo="Este mes">
          <li className="px-4 pt-3 pb-2">
            <div className="flex items-baseline justify-between">
              <span className="etiqueta">Gastaste</span>
              <span className="etiqueta">Entró</span>
            </div>
            <div className="flex items-baseline justify-between">
              <Monto valor="38210.5" moneda="ARS" tono="gasto" tamano="lg" />
              <Monto valor="0" moneda="ARS" tono="ingreso" tamano="md" />
            </div>
          </li>
          {[
            ["🛒", "#16A34A", "Comida / Súper", "21400", 56],
            ["🎉", "#DB2777", "Salidas", "12000", 31],
            ["🔁", "#7C3AED", "Suscripciones", "2181.59", 6],
          ].map(([icono, color, nombre, monto, pct]) => (
            <FilaLista
              key={nombre as string}
              icono={icono}
              color={color as string}
              titulo={nombre}
              subtitulo={
                <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full" style={{ width: `${pct}%`, background: color as string }} />
                </span>
              }
              trailing={<Monto valor={monto as string} moneda="ARS" tamano="sm" />}
            />
          ))}
        </ListaAgrupada>

        <section aria-label="Meta" className="space-y-2">
          <div className="flex items-baseline justify-between px-1">
            <h2 className="titulo">Meta</h2>
            <span className="etiqueta">31/12/2027</span>
          </div>
          <div className="rounded-[var(--radius-lista)] bg-card p-4">
            <div className="flex items-baseline gap-1.5">
              <Monto valor="1000" moneda="USD" tono="meta" tamano="lg" />
              <span className="etiqueta">
                de <Monto valor="20000" moneda="USD" tamano="sm" className="text-muted-foreground" />
              </span>
            </div>
            <div
              className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuenow={3}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progreso de la meta"
            >
              <div className="h-full w-[3.3%] rounded-full bg-meta" />
            </div>
            <p className="mt-2.5 text-[15px]">
              ✅ Vas en ritmo <span className="text-muted-foreground">· necesitás US$ 2.231 por mes</span>
            </p>
          </div>
        </section>

        <ListaAgrupada>
          <FilaLista href="/personas" icono="🤝" color="var(--ingreso)" titulo="Te deben" trailing={<Monto valor="8500" moneda="ARS" tono="ingreso" tamano="sm" />} chevron />
          <FilaLista href="/freelance" icono="🧑‍💻" color="var(--freelance)" titulo="Por cobrar" trailing={<Monto valor="150000" moneda="ARS" tono="freelance" tamano="sm" />} chevron />
          <FilaLista href="/fijos" icono="📌" color="var(--fijo)" titulo="Fijos pendientes" trailing={<span className="text-[15px] font-medium text-fijo">1</span>} chevron />
        </ListaAgrupada>

        <ListaAgrupada titulo="Últimos movimientos">
          <FilaLista icono="🛒" color="#16A34A" titulo="Súper Coto" subtitulo="Mercado Pago · hoy" trailing={<Monto valor="-21400" moneda="ARS" tono="gasto" tamano="sm" />} />
          <FilaLista icono="🎉" color="#DB2777" titulo="Birra con Nico y Beto" subtitulo="Efectivo ARS · compartido" trailing={<Monto valor="-4000" moneda="ARS" tono="gasto" tamano="sm" />} />
          <FilaLista icono="💼" color="#15803D" titulo="Sueldo" subtitulo="Efectivo USD · ayer" trailing={<Monto valor="2000" moneda="USD" tono="ingreso" tamano="sm" />} />
          <FilaLista icono="🔁" color="#7C3AED" titulo="iCloud 50 GB" subtitulo="Mercado Pago · fijo" trailing={<Monto valor="-2181.59" moneda="ARS" tono="gasto" tamano="sm" />} />
        </ListaAgrupada>

        <hr className="border-border" />

        {/* Piezas del sistema */}
        <section className="space-y-3">
          <h2 className="titulo px-1">Colores</h2>
          <ListaAgrupada>
            {paleta.map((c) => (
              <li key={c.nombre} className="flex min-h-11 items-center gap-3 border-b border-border px-4 py-2 last:border-b-0">
                <span className={`size-7 rounded-full ${c.clase}`} />
                <span className="flex-1 text-[15px] font-medium">{c.nombre}</span>
                <span className="etiqueta">{c.uso}</span>
              </li>
            ))}
          </ListaAgrupada>
        </section>

        <section className="space-y-3">
          <h2 className="titulo px-1">Tipografía</h2>
          <div className="space-y-3 rounded-[var(--radius-lista)] bg-card p-4">
            <p className="monto-hero">87.044</p>
            <p className="monto-lg">US$ 1.000</p>
            <p className="titulo">Este mes</p>
            <p className="cuerpo">Cargar un gasto tiene que tardar menos de 10 segundos.</p>
            <p className="etiqueta">Mercado Pago · hoy</p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="titulo px-1">Montos</h2>
          <div className="space-y-2 rounded-[var(--radius-lista)] bg-card p-4">
            <Monto valor="2181.59" moneda="ARS" tamano="hero" />
            <div><Monto valor="2181.59" moneda="ARS" tamano="lg" /></div>
            <div><Monto valor="2181.59" moneda="ARS" tamano="md" /></div>
            <div><Monto valor="2181.59" moneda="ARS" tamano="sm" /></div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-2">
              {tonos.map((t) => (
                <Monto key={t} valor={t === "gasto" ? "-1500" : "1500"} moneda="USD" tono={t} tamano="md" />
              ))}
            </div>
          </div>
        </section>

        <DemoInteractiva />

        <section className="space-y-3">
          <h2 className="titulo px-1">Vacío</h2>
          <div className="rounded-[var(--radius-lista)] bg-card">
            <EstadoVacio emoji="🌱" texto="Todavía no cargaste nada este mes" accion="Cargar" href="/cargar" />
          </div>
        </section>
      </main>
      <BarraInferior />
    </div>
  );
}
