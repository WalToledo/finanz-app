"use client";

import { useSyncExternalStore } from "react";
import { Bar, BarChart, Cell, Line, LineChart, Pie, PieChart, ReferenceLine, Tooltip, XAxis, YAxis } from "recharts";
import { formatearMonto, type Moneda } from "@/lib/formato";

// Recharts genera ids con Math.random y mide el DOM: se dibuja solo en el cliente.
const nada = () => () => {};
function useEnCliente() {
  return useSyncExternalStore(nada, () => true, () => false);
}
function Lugar({ aspecto, max }: { aspecto: number; max?: number }) {
  return <div aria-hidden style={{ width: "100%", maxWidth: max, aspectRatio: aspecto }} />;
}

// Los numeric llegan como string; acá solo se convierten para dibujar.
const num = (v: string | null) => (v === null ? null : Number(v));
const compacto = new Intl.NumberFormat("es-AR", { notation: "compact", maximumFractionDigits: 1 });
const eje = { fontSize: 11, fill: "var(--muted-foreground)" };
const tooltip = {
  contentStyle: { background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 13 },
  labelStyle: { color: "var(--muted-foreground)" },
};

export function GraficoDona({
  datos,
  moneda,
}: {
  datos: { nombre: string | null; total: string | null; color: string | null }[];
  moneda: Moneda;
}) {
  const enCliente = useEnCliente();
  const data = datos.map((d) => ({
    name: d.nombre ?? "",
    value: Number(d.total ?? 0),
    fill: d.color ?? "var(--muted-foreground)",
  }));
  if (!enCliente) return <Lugar aspecto={1} max={200} />;
  return (
    <PieChart style={{ width: "100%", maxWidth: 200, aspectRatio: 1 }} responsive aria-label="Gastos por categoría">
      <Pie
        data={data}
        dataKey="value"
        nameKey="name"
        innerRadius="62%"
        outerRadius="100%"
        paddingAngle={2}
        cornerRadius={4}
        stroke="none"
        isAnimationActive={false}
      >
        {data.map((d) => (
          <Cell key={d.name} fill={d.fill} />
        ))}
      </Pie>
      <Tooltip {...tooltip} formatter={(v) => formatearMonto(Number(v), moneda)} />
    </PieChart>
  );
}

export function GraficoMeses({ datos }: { datos: { etiqueta: string; gastos: string; ingresos: string }[] }) {
  const enCliente = useEnCliente();
  const data = datos.map((d) => ({ etiqueta: d.etiqueta, Gastos: num(d.gastos), Ingresos: num(d.ingresos) }));
  if (!enCliente) return <Lugar aspecto={1.6} />;
  return (
    <BarChart
      style={{ width: "100%", aspectRatio: 1.6 }}
      responsive
      data={data}
      margin={{ top: 8, right: 4, left: -8, bottom: 0 }}
      barGap={1}
    >
      <XAxis dataKey="etiqueta" tick={eje} tickLine={false} axisLine={false} interval={0} />
      <YAxis tick={eje} tickLine={false} axisLine={false} tickFormatter={(v) => compacto.format(v)} width={52} />
      <Tooltip {...tooltip} cursor={{ fill: "var(--muted)" }} formatter={(v) => formatearMonto(Number(v), "ARS")} />
      <Bar dataKey="Ingresos" fill="var(--ingreso)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
      <Bar dataKey="Gastos" fill="var(--gasto)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
    </BarChart>
  );
}

export function GraficoMeta({
  datos,
  objetivo,
  moneda,
}: {
  datos: { etiqueta: string; actual: string | null; plan: string | null; ritmo: string | null }[];
  objetivo: string;
  moneda: Moneda;
}) {
  const enCliente = useEnCliente();
  const data = datos.map((d) => ({
    etiqueta: d.etiqueta,
    Real: num(d.actual),
    Plan: num(d.plan),
    Ritmo: num(d.ritmo),
  }));
  const hayRitmo = data.some((d) => d.Ritmo !== null);
  if (!enCliente) return <Lugar aspecto={1.5} />;
  return (
    <LineChart
      style={{ width: "100%", aspectRatio: 1.5 }}
      responsive
      data={data}
      margin={{ top: 12, right: 8, left: -8, bottom: 0 }}
    >
      <XAxis dataKey="etiqueta" tick={eje} tickLine={false} axisLine={false} minTickGap={8} />
      <YAxis
        tick={eje}
        tickLine={false}
        axisLine={false}
        tickFormatter={(v) => compacto.format(v)}
        width={52}
        domain={[0, (max: number) => Math.max(max, Number(objetivo))]}
      />
      <Tooltip {...tooltip} formatter={(v) => formatearMonto(Number(v), moneda)} />
      <ReferenceLine y={Number(objetivo)} stroke="var(--primary)" strokeDasharray="4 4" />
      <Line
        dataKey="Plan"
        stroke="var(--muted-foreground)"
        strokeDasharray="5 4"
        dot={false}
        strokeWidth={2}
        connectNulls
        isAnimationActive={false}
      />
      {hayRitmo && (
        <Line
          dataKey="Ritmo"
          stroke="var(--pendiente)"
          strokeDasharray="2 3"
          dot={false}
          strokeWidth={2}
          connectNulls
          isAnimationActive={false}
        />
      )}
      <Line
        dataKey="Real"
        stroke="var(--primary)"
        strokeWidth={2.5}
        dot={{ r: 3, fill: "var(--primary)" }}
        connectNulls
        isAnimationActive={false}
      />
    </LineChart>
  );
}
