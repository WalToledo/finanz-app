"use client";

import { Briefcase, CheckCircle } from "@phosphor-icons/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CampoMonto } from "@/components/campo-monto";
import { Chip } from "@/components/chip";
import { FilaLista, ListaAgrupada } from "@/components/lista-agrupada";
import { Monto } from "@/components/monto";
import { Compartir } from "@/components/compartir";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import type { DatosFreelance } from "@/lib/consultas/freelance";
import { formatearFecha, type Moneda } from "@/lib/formato";
import { mensajeCobro } from "@/lib/mensajes";
import { aDecimal } from "@/lib/validaciones";
import { cobrar, crearCobro, descobrar } from "./acciones";

type Cobro = DatosFreelance["cobros"][number];
const valido = (t: string) => /^\d{1,12}(,\d{1,2})?$/.test(t) && /[1-9]/.test(t);
const claseInput =
  "h-12 w-full rounded-[var(--radius-boton)] border border-border bg-card px-4 text-base outline-none focus:border-primary";

export function Cobros({ d, hoy }: { d: DatosFreelance; hoy: string }) {
  const router = useRouter();
  const [aCobrar, setACobrar] = useState<Cobro | null>(null);
  const [nuevo, setNuevo] = useState(false);
  const pendientes = d.cobros.filter((c) => c.estado === "pendiente");
  const cobrados = d.cobros.filter((c) => c.estado === "cobrado");

  async function deshacerCobro(id: string) {
    const r = await descobrar(id);
    if (r.ok) toast("Listo, volvió a pendiente.");
    else toast.error(r.error);
    router.refresh();
  }

  return (
    <>
      <Button className="h-12 w-full rounded-[var(--radius-boton)] text-base" onClick={() => setNuevo(true)}>
        + Nuevo cobro pendiente
      </Button>

      <ListaAgrupada titulo="Por cobrar">
        {pendientes.length === 0 ? (
          <li className="cuerpo px-4 py-4 text-muted-foreground">No tenés cobros pendientes</li>
        ) : (
          pendientes.map((c) => (
            <FilaLista
              key={c.id}
              icono={<Briefcase size={22} />}
              titulo={c.trabajo}
              subtitulo={`${c.cliente} · ${formatearFecha(c.fecha)}${c.nota ? ` · ${c.nota}` : ""}`}
              onClick={() => setACobrar(c)}
              trailing={<Monto valor={c.monto} moneda={c.moneda} tono="freelance" tamano="sm" />}
              chevron
            />
          ))
        )}
      </ListaAgrupada>

      {cobrados.length > 0 && (
        <ListaAgrupada titulo="Cobrados (últimos 90 días)">
          {cobrados.map((c) => (
            <FilaLista
              key={c.id}
              icono={<CheckCircle size={22} />}
              titulo={c.trabajo}
              subtitulo={c.cliente}
              trailing={
                <button
                  type="button"
                  onClick={() => deshacerCobro(c.id)}
                  className="presionable min-h-11 px-1 text-[14px] font-medium text-primary"
                >
                  Deshacer
                </button>
              }
            />
          ))}
        </ListaAgrupada>
      )}

      <Drawer open={!!aCobrar} onOpenChange={(o) => !o && setACobrar(null)}>
        <DrawerContent>
          {aCobrar && (
            <FormCobrar
              key={aCobrar.id}
              cobro={aCobrar}
              cuentas={d.cuentas}
              hoy={hoy}
              onListo={(id) => {
                setACobrar(null);
                toast("Cobrado", {
                  duration: 8000,
                  action: { label: "Deshacer", onClick: () => deshacerCobro(id) },
                });
                router.refresh();
              }}
            />
          )}
        </DrawerContent>
      </Drawer>

      <Drawer open={nuevo} onOpenChange={setNuevo}>
        <DrawerContent>
          {nuevo && (
            <FormNuevo
              clientes={d.clientes}
              hoy={hoy}
              onListo={() => {
                setNuevo(false);
                toast("Cobro cargado");
                router.refresh();
              }}
            />
          )}
        </DrawerContent>
      </Drawer>
    </>
  );
}

function FormCobrar({
  cobro,
  cuentas,
  hoy,
  onListo,
}: {
  cobro: Cobro;
  cuentas: DatosFreelance["cuentas"];
  hoy: string;
  onListo: (cobroId: string) => void;
}) {
  const [cuentaId, setCuentaId] = useState(cuentas.find((c) => c.moneda === cobro.moneda)?.id ?? cuentas[0]?.id);
  const [monto, setMonto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const cuenta = cuentas.find((c) => c.id === cuentaId);
  const otraMoneda = !!cuenta && cuenta.moneda !== cobro.moneda;
  const listo = !!cuenta && (!otraMoneda || valido(monto));

  async function confirmar() {
    if (!listo || enviando) return;
    setEnviando(true);
    const r = await cobrar({ cobro_id: cobro.id, cuenta_id: cuentaId, fecha: hoy, monto: otraMoneda ? aDecimal(monto) : undefined });
    setEnviando(false);
    if (!r.ok) return void toast.error(r.error);
    onListo(cobro.id);
  }

  return (
    <div className="space-y-5 px-4 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
      <div>
        <DrawerTitle className="titulo">Cobrado</DrawerTitle>
        <p className="etiqueta">
          {cobro.trabajo} · {cobro.cliente}
        </p>
        {cobro.nota && <p className="cuerpo mt-1 whitespace-pre-wrap">{cobro.nota}</p>}
        <Monto valor={cobro.monto} moneda={cobro.moneda} tono="freelance" tamano="lg" className="mt-1" />
      </div>
      <Compartir texto={mensajeCobro(cobro)} />
      <section className="space-y-2">
        <h2 className="etiqueta px-1">¿A qué cuenta entró?</h2>
        <div className="flex flex-wrap gap-2">
          {cuentas.map((c) => (
            <Chip key={c.id} seleccionado={cuentaId === c.id} onClick={() => setCuentaId(c.id)}>
              {c.nombre}
            </Chip>
          ))}
        </div>
      </section>
      {otraMoneda && cuenta && (
        <div className="rounded-[var(--radius-lista)] bg-muted/50">
          <p className="etiqueta px-4 pt-3">La cuenta es en otra moneda: ¿cuánto entró?</p>
          <CampoMonto moneda={cuenta.moneda as Moneda} valor={monto} onCambio={setMonto} etiqueta="Cuánto entró" />
        </div>
      )}
      <Button className="h-12 w-full text-base" disabled={!listo || enviando} onClick={confirmar}>
        {enviando ? "Guardando…" : "Marcar cobrado"}
      </Button>
    </div>
  );
}

function FormNuevo({
  clientes,
  hoy,
  onListo,
}: {
  clientes: DatosFreelance["clientes"];
  hoy: string;
  onListo: () => void;
}) {
  const [cliente, setCliente] = useState("");
  const [trabajo, setTrabajo] = useState("");
  const [nota, setNota] = useState("");
  const [monto, setMonto] = useState("");
  const [moneda, setMoneda] = useState<Moneda>("ARS");
  const [enviando, setEnviando] = useState(false);
  const listo = cliente.trim() && trabajo.trim() && valido(monto);

  async function guardar() {
    if (!listo || enviando) return;
    setEnviando(true);
    const existente = clientes.find((c) => c.nombre.toLowerCase() === cliente.trim().toLowerCase());
    const r = await crearCobro({
      cliente: existente ? { id: existente.id } : { nombre: cliente.trim() },
      trabajo,
      nota: nota.trim() || undefined,
      monto: aDecimal(monto),
      moneda,
      fecha: hoy,
    });
    setEnviando(false);
    if (!r.ok) return void toast.error(r.error);
    onListo();
  }

  return (
    <div className="space-y-4 px-4 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
      <DrawerTitle className="titulo">Nuevo cobro</DrawerTitle>
      <CampoMonto moneda={moneda} valor={monto} onCambio={setMonto} />
      <div className="flex justify-center gap-2">
        {(["ARS", "USD"] as const).map((m) => (
          <Chip key={m} seleccionado={moneda === m} onClick={() => setMoneda(m)}>
            {m === "ARS" ? "Pesos" : "Dólares"}
          </Chip>
        ))}
      </div>
      <input list="clientes-cobro" value={cliente} onChange={(e) => setCliente(e.target.value)} placeholder="Cliente" autoComplete="off" maxLength={60} className={claseInput} />
      <datalist id="clientes-cobro">
        {clientes.map((c) => (
          <option key={c.id} value={c.nombre} />
        ))}
      </datalist>
      <input value={trabajo} onChange={(e) => setTrabajo(e.target.value)} placeholder="Qué trabajo fue" maxLength={200} className={claseInput} />
      <textarea value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Qué acordaron (opcional). Ej: landing + 2 cambios, mitad al entregar" maxLength={1000} rows={3} className="w-full rounded-[var(--radius-boton)] border border-border bg-card px-4 py-3 text-base outline-none focus:border-primary" />
      <Button className="h-12 w-full text-base" disabled={!listo || enviando} onClick={guardar}>
        {enviando ? "Guardando…" : "Guardar"}
      </Button>
    </div>
  );
}
