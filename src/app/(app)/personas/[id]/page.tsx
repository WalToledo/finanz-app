import Link from "next/link";
import { notFound } from "next/navigation";
import { CaretLeft } from "@phosphor-icons/react/ssr";
import { FilaLista, ListaAgrupada } from "@/components/lista-agrupada";
import { Monto } from "@/components/monto";
import { Button } from "@/components/ui/button";
import { persona } from "@/lib/consultas/personas";
import { Compartir } from "@/components/compartir";
import { formatearFecha } from "@/lib/formato";
import { mensajePersona } from "@/lib/mensajes";
import { iconoMovimiento } from "@/components/icono-tipo";
import { NOMBRE_TIPO } from "@/lib/movimientos";
import { obtenerUsuario } from "@/lib/sesion";
import { conCarga } from "@/components/esqueleto";

export const metadata = { title: "Persona · Finanzas" };

// Desde el lado de la persona: + es que te debe más, − que te debe menos (o le debés).
const SUMA = new Set(["gasto_compartido", "preste", "le_pague"]);

async function PersonaPage({ params }: PageProps<"/personas/[id]">) {
  const [{ id }, usuario] = await Promise.all([params, obtenerUsuario()]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const p = await persona(usuario.id, id);
  if (!p) notFound();
  const pendientes = p.saldos.filter((s) => Number(s.saldo) !== 0);

  return (
    <div className="space-y-6">
      <header>
        <Link href="/personas" className="-ml-1 inline-flex min-h-11 items-center text-[15px] text-primary">
          <CaretLeft className="size-5" /> Personas
        </Link>
        <h1 className="titulo text-marca">{p.nombre}</h1>
      </header>

      <section className="space-y-3 rounded-[var(--radius-lista)] bg-card p-4">
        {pendientes.length === 0 ? (
          <p className="cuerpo">Están a mano</p>
        ) : (
          pendientes.map((s) => {
            const teDebe = Number(s.saldo) > 0;
            const abs = s.saldo.replace("-", "");
            return (
              <div key={s.moneda} className="space-y-2">
                <p className="etiqueta">{teDebe ? "Te debe" : "Le debés"}</p>
                <Monto valor={abs} moneda={s.moneda} tono={teDebe ? "ingreso" : "gasto"} tamano="lg" />
                <Button asChild className="h-11 w-full rounded-[var(--radius-boton)] text-[15px]">
                  <Link href={`/cargar?tipo=${teDebe ? "me_devolvieron" : "le_pague"}&persona=${p.id}&monto=${abs}&moneda=${s.moneda}`}>
                    {teDebe ? "Me devolvió" : "Le pagué"}
                  </Link>
                </Button>
                <Compartir texto={mensajePersona(p.nombre, s.saldo, s.moneda, p.historial)} />
              </div>
            );
          })
        )}
      </section>

      <ListaAgrupada titulo="Historial">
        {p.historial.map((m) => (
          <FilaLista
            key={m.id}
            href={`/movimientos/${m.id}`}
            icono={iconoMovimiento(m)}
            envolver
            titulo={m.detalle ?? m.categoria ?? NOMBRE_TIPO[m.tipo]}
            subtitulo={`${NOMBRE_TIPO[m.tipo]} · ${formatearFecha(m.fecha)}`}
            trailing={
              <Monto
                valor={SUMA.has(m.tipo) ? m.monto : `-${m.monto}`}
                moneda={m.moneda}
                tono={SUMA.has(m.tipo) ? "ingreso" : "gasto"}
                tamano="sm"
              />
            }
          />
        ))}
      </ListaAgrupada>
    </div>
  );
}

export default conCarga(PersonaPage);
