import { EstadoVacio } from "@/components/estado-vacio";
import { FilaLista, ListaAgrupada } from "@/components/lista-agrupada";
import { Monto } from "@/components/monto";
import { fijosDelMes } from "@/lib/consultas/fijos";
import { obtenerUsuario } from "@/lib/sesion";
import { conCarga } from "@/components/esqueleto";

export const metadata = { title: "Gastos fijos · Finanzas" };

const ESTADO: Record<string, { texto: string; clase: string; icono: string }> = {
  pagado: { texto: "Pagado", clase: "text-ingreso", icono: "✅" },
  vencido: { texto: "Vencido", clase: "text-gasto", icono: "⚠️" },
  pendiente: { texto: "Pendiente", clase: "text-pendiente", icono: "📌" },
};

async function FijosPage() {
  const usuario = await obtenerUsuario();
  const fijos = await fijosDelMes(usuario.id);
  return (
    <div className="space-y-6">
      <h1 className="titulo text-marca">Gastos fijos</h1>
      {fijos.length === 0 ? (
        <div className="rounded-[var(--radius-lista)] bg-card">
          <EstadoVacio emoji="📌" texto="No tenés gastos fijos." accion="Volver al inicio" href="/" />
        </div>
      ) : (
        <ListaAgrupada titulo="Este mes">
          {fijos.map((f) => {
            const e = ESTADO[f.estado ?? "pendiente"] ?? ESTADO.pendiente;
            return (
              <FilaLista
                key={f.id}
                href={f.estado === "pagado" ? undefined : `/cargar?fijo=${f.id}`}
                icono={e.icono}
                color="var(--fijo)"
                titulo={f.nombre}
                subtitulo={
                  <span className={e.clase}>
                    {e.texto}
                    {f.dia_pago ? ` · vence el ${f.dia_pago}` : ""}
                    {f.estado !== "pagado" ? " · tocá para cargarlo" : ""}
                  </span>
                }
                trailing={f.monto_aprox ? <Monto valor={f.monto_aprox} moneda={f.moneda ?? "ARS"} tamano="sm" /> : undefined}
                chevron={f.estado !== "pagado"}
              />
            );
          })}
        </ListaAgrupada>
      )}
    </div>
  );
}

export default conCarga(FijosPage);
