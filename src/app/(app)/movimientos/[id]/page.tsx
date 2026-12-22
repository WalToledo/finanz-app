import { Emoji } from "@/components/emoji";
import Link from "next/link";
import { notFound } from "next/navigation";
import { X } from "@phosphor-icons/react/ssr";
import { Monto } from "@/components/monto";
import { catalogos } from "@/lib/consultas/catalogos";
import { detalleMovimiento, type DetalleMovimiento } from "@/lib/consultas/movimientos";
import { hoyAR } from "@/lib/fecha";
import { formatearFecha } from "@/lib/formato";
import { NOMBRE_TIPO } from "@/lib/movimientos";
import { obtenerUsuario } from "@/lib/sesion";
import { FormularioCarga } from "../../cargar/formulario-carga";
import { aTexto, type Inicial, type TipoUI } from "../../cargar/tipos";
import { BotonBorrar } from "./boton-borrar";
import { conCarga } from "@/components/esqueleto";

export const metadata = { title: "Movimiento · Finanzas" };

/** Movimiento de la base → estado inicial del formulario. */
function aInicial(m: DetalleMovimiento): Inicial {
  const compartido = m.tipo === "gasto_compartido";
  return {
    tipo: m.tipo as TipoUI,
    monto: aTexto(m.monto),
    cuentaId: m.cuenta_id,
    destinoId: m.cuenta_destino_id,
    montoDestino: m.monto_destino ? aTexto(m.monto_destino) : "",
    categoriaId: m.categoria_id,
    fijoId: m.gasto_fijo_id,
    personas: m.personas.map((p) => ({ id: p.id, nombre: p.nombre })),
    miParte: compartido ? aTexto(m.mi_parte ?? "0") : null,
    partes: compartido ? m.personas.map((p) => aTexto(p.monto)) : null,
    moneda: m.moneda,
    cliente: m.cliente ?? "",
    fecha: m.fecha,
    detalle: m.detalle ?? "",
  };
}

async function MovimientoPage({ params }: PageProps<"/movimientos/[id]">) {
  const [{ id }, usuario] = await Promise.all([params, obtenerUsuario()]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [m, c] = await Promise.all([detalleMovimiento(usuario.id, id), catalogos(usuario.id)]);
  if (!m) notFound();

  // Saldo inicial y arqueo no se editan: se muestran, y el arqueo se puede borrar.
  if (m.tipo === "saldo_inicial" || m.tipo === "ajuste") {
    return (
      <div className="space-y-6">
        <header className="flex items-center justify-between">
          <h1 className="titulo text-marca">{NOMBRE_TIPO[m.tipo]}</h1>
          <Link href="/movimientos" aria-label="Cerrar" className="presionable -mr-2 grid size-11 place-items-center rounded-full text-muted-foreground">
            <X className="size-6" />
          </Link>
        </header>
        <div className="space-y-1 rounded-[var(--radius-lista)] bg-card p-4">
          <Monto valor={m.monto} moneda={m.moneda} tamano="lg" />
          <p className="etiqueta">{formatearFecha(m.fecha)}</p>
          {m.detalle && <p className="cuerpo pt-2">{m.detalle}</p>}
        </div>
        {m.tipo === "ajuste" ? (
          <BotonBorrar id={m.id} />
        ) : (
          <p className="etiqueta px-1">El saldo inicial no se cambia: si no coincide, hacé un arqueo.</p>
        )}
      </div>
    );
  }

  return (
    <>
      {m.cobro_id && (
        <p className="etiqueta mb-4 rounded-[var(--radius-boton)] bg-card px-4 py-3">
          <Emoji e="🧑‍💻" tamano={18} /> Este ingreso viene de un cobro. Para deshacerlo, andá a <Link href="/freelance" className="text-primary">Freelance</Link>.
        </p>
      )}
      <FormularioCarga c={c} inicial={aInicial(m)} hoy={hoyAR()} edicion={{ id: m.id, volverA: "/movimientos" }} />
    </>
  );
}

export default conCarga(MovimientoPage);
