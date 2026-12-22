"use client";

import dynamic from "next/dynamic";

// Recharts pesa ~200 KB: se baja aparte, después de pintar la pantalla, con un hueco del mismo tamaño.
const lugar = (aspecto: number, max?: number) =>
  function Lugar() {
    return <div aria-hidden style={{ width: "100%", maxWidth: max, aspectRatio: aspecto }} />;
  };

export const GraficoDona = dynamic(() => import("./graficos-recharts").then((m) => m.GraficoDona), {
  ssr: false,
  loading: lugar(1, 200),
});
export const GraficoMeses = dynamic(() => import("./graficos-recharts").then((m) => m.GraficoMeses), {
  ssr: false,
  loading: lugar(1.6),
});
export const GraficoMeta = dynamic(() => import("./graficos-recharts").then((m) => m.GraficoMeta), {
  ssr: false,
  loading: lugar(1.5),
});
