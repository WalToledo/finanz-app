"use client";

import { IconoTipo } from "@/components/icono-tipo";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { X } from "@phosphor-icons/react";
import { CampoMonto } from "@/components/campo-monto";
import { Chip } from "@/components/chip";
import { GrillaCategorias } from "@/components/grilla-categorias";
import { Monto } from "@/components/monto";
import { Button } from "@/components/ui/button";
import type { Catalogos } from "@/lib/consultas/catalogos";
import { formatearMonto, type Moneda } from "@/lib/formato";
import { aDecimal, centavos, deCentavos, esquemaArqueo, esquemaMovimiento, repartir, type NuevoMovimiento } from "@/lib/validaciones";
import { cn } from "@/lib/utils";
import { deshacer, editar, hacerArqueo, registrar } from "./acciones";
import { TIPOS, aTexto as decimalATexto, type Inicial, type PersonaSel, type TipoUI } from "./tipos";

const UNA_PERSONA = new Set<TipoUI>(["preste", "me_devolvieron", "debo", "le_pague"]);
const claveCuenta = (t: TipoUI) => `finanzas:cuenta:${t}`;
/** Centavos → texto como lo escribe el usuario ("1500" / "1500,5"). */
const aTexto = (c: number) => decimalATexto(deCentavos(c));
const valido = (texto: string) => /^\d{1,12}(,\d{1,2})?$/.test(texto);

export function FormularioCarga({
  c,
  inicial,
  hoy,
  edicion,
  borrador,
}: {
  c: Catalogos;
  inicial: Inicial;
  hoy: string;
  /** Si viene, el formulario edita ese movimiento en vez de cargar uno nuevo. */
  edicion?: { id: string; volverA: string };
  /** Corregir un borrador de la carga por voz: no guarda, devuelve los datos ya validados. */
  borrador?: { alListo: (datos: NuevoMovimiento) => void; alCerrar: () => void };
}) {
  const router = useRouter();
  // Una clave por carga: si se corta la red y se reintenta, no se duplica (registrar_movimiento).
  const clave = useRef<string | null>(null);
  const [tipo, setTipo] = useState<TipoUI>(inicial.tipo);
  const [monto, setMonto] = useState(inicial.monto ?? "");
  const [cuentaId, setCuentaId] = useState<string | null>(inicial.cuentaId ?? c.cuentas[0]?.id ?? null);
  const [destinoId, setDestinoId] = useState<string | null>(inicial.destinoId ?? null);
  const [montoDestino, setMontoDestino] = useState(inicial.montoDestino ?? "");
  const [categoriaId, setCategoriaId] = useState<string | null>(inicial.categoriaId ?? null);
  const [fijoId, setFijoId] = useState<string | null>(inicial.fijoId ?? null);
  const [personas, setPersonas] = useState<PersonaSel[]>(inicial.personas ?? []);
  const [miParte, setMiParte] = useState<string | null>(inicial.miParte ?? null); // null = parte igual a la de cada uno
  const [partes, setPartes] = useState<string[] | null>(inicial.partes ?? null); // null = repartido en partes iguales
  const [moneda, setMoneda] = useState<Moneda>(inicial.moneda ?? "ARS");
  const [cliente, setCliente] = useState(inicial.cliente ?? "");
  const [fecha, setFecha] = useState(inicial.fecha ?? hoy);
  const [detalle, setDetalle] = useState(inicial.detalle ?? "");
  const [enviando, setEnviando] = useState(false);
  const [borrando, setBorrando] = useState(false);
  // La cuenta que vino precargada (edición, gasto fijo) no se pisa con la última usada.
  const [cuentaElegida, setCuentaElegida] = useState(!!inicial.cuentaId);

  const cuenta = c.cuentas.find((x) => x.id === cuentaId);
  const destino = c.cuentas.find((x) => x.id === destinoId);
  const monedaActual: Moneda = tipo === "debo" ? moneda : ((cuenta?.moneda as Moneda) ?? "ARS");
  const cambiaMoneda = tipo === "transferencia" && !!destino && !!cuenta && destino.moneda !== cuenta.moneda;
  const categoriasTipo = c.categorias
    .filter((x) => x.tipo === (tipo === "ingreso" ? "ingreso" : "gasto"))
    .map((x) => ({ id: x.id, nombre: x.nombre, icono: x.icono ?? "📦", color: x.color ?? "#6B7280" }));
  const porQue = ["preste", "debo", "gasto_compartido", "me_devolvieron", "le_pague"].includes(tipo);
  const esFreelance = tipo === "ingreso" && c.categorias.find((x) => x.id === categoriaId)?.nombre === "Freelance";

  // Última cuenta usada para este tipo (se lee después de montar: localStorage no existe en el servidor).
  useEffect(() => {
    if (cuentaElegida) return;
    const guardada = localStorage.getItem(claveCuenta(tipo));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza con localStorage, que solo existe en el cliente
    if (guardada && c.cuentas.some((x) => x.id === guardada)) setCuentaId(guardada);
  }, [tipo, c.cuentas, cuentaElegida]);

  function cambiarTipo(t: TipoUI) {
    setTipo(t);
    setCategoriaId(null);
    setFijoId(null);
    setPartes(null);
    if (UNA_PERSONA.has(t)) setPersonas((ps) => ps.slice(0, 1));
    if (t === "arqueo") setCuentaId(c.cuentas.find((x) => x.nombre.toLowerCase().includes("efectivo"))?.id ?? cuentaId);
  }

  function elegirFijo(id: string) {
    if (fijoId === id) return setFijoId(null);
    const f = c.fijos.find((x) => x.id === id);
    setFijoId(id);
    if (!f) return;
    if (f.monto_aprox) setMonto(aTexto(centavos(f.monto_aprox)));
    if (f.cuenta_id) {
      setCuentaId(f.cuenta_id);
      setCuentaElegida(true);
    }
    if (f.categoria_id) setCategoriaId(f.categoria_id);
  }

  function alternarPersona(p: PersonaSel) {
    setPartes(null);
    setPersonas((ps) => {
      const esta = ps.some((x) => x.nombre.toLowerCase() === p.nombre.toLowerCase());
      if (UNA_PERSONA.has(tipo)) return esta ? [] : [p];
      return esta ? ps.filter((x) => x.nombre.toLowerCase() !== p.nombre.toLowerCase()) : [...ps, p];
    });
  }

  // Reparto del compartido, todo en centavos.
  const totalC = valido(monto) ? centavos(aDecimal(monto)) : 0;
  const iguales = repartir(totalC, personas.length + 1); // la última parte (la más chica) es la mía
  const miParteC = miParte !== null && valido(miParte) ? centavos(aDecimal(miParte)) : miParte === null ? (iguales.at(-1) ?? 0) : 0;
  const partesC =
    partes?.map((t) => (valido(t) ? centavos(aDecimal(t)) : 0)) ??
    (miParte === null ? iguales.slice(0, -1) : repartir(totalC - miParteC, personas.length));
  const faltaRepartir = totalC - miParteC - partesC.reduce((a, b) => a + b, 0);

  const ref = (p: PersonaSel) => (p.id ? { id: p.id } : { nombre: p.nombre });
  const datos = (() => {
    const base = { tipo, fecha, monto: aDecimal(monto), detalle: detalle.trim() || undefined };
    switch (tipo) {
      case "gasto":
        return { ...base, cuenta_id: cuentaId, categoria_id: categoriaId, gasto_fijo_id: fijoId ?? undefined };
      case "gasto_compartido":
        return {
          ...base,
          cuenta_id: cuentaId,
          categoria_id: categoriaId,
          mi_parte: deCentavos(miParteC),
          personas: personas.map((p, i) => ({ ...ref(p), monto: deCentavos(partesC[i] ?? 0) })),
        };
      case "ingreso": {
        const nombre = cliente.trim();
        const existente = c.clientes.find((x) => x.nombre.toLowerCase() === nombre.toLowerCase());
        const ref = !esFreelance || !nombre ? undefined : existente ? { id: existente.id } : { nombre };
        return { ...base, cuenta_id: cuentaId, categoria_id: categoriaId, cliente: ref };
      }
      case "transferencia":
        return {
          ...base,
          cuenta_id: cuentaId,
          cuenta_destino_id: destinoId,
          monto_destino: cambiaMoneda ? aDecimal(montoDestino) : undefined,
        };
      case "debo":
        return { ...base, moneda, categoria_id: categoriaId, persona: personas[0] && ref(personas[0]) };
      case "arqueo":
        return { cuenta_id: cuentaId, contado: aDecimal(monto || "x") };
      default:
        return { ...base, cuenta_id: cuentaId, persona: personas[0] && ref(personas[0]) };
    }
  })();
  const chequeo = tipo === "arqueo" ? esquemaArqueo.safeParse(datos) : esquemaMovimiento.safeParse(datos);
  const falta = chequeo.success ? null : chequeo.error.issues[0]?.message;
  const faltaTransferencia = cambiaMoneda && !valido(montoDestino) ? "Poné cuánto llegó." : null;
  const listo = chequeo.success && !faltaTransferencia;

  async function guardar() {
    if (!listo || enviando) return;
    if (borrador && tipo !== "arqueo") return borrador.alListo(chequeo.data as NuevoMovimiento);
    setEnviando(true);
    if (tipo === "arqueo") {
      const r = await hacerArqueo(datos);
      setEnviando(false);
      if (!r.ok) return void toast.error(r.error);
      toast(Number(r.dato) === 0 ? "Coincide, no hay nada que ajustar" : `Arqueo guardado: ajuste de ${formatearMonto(r.dato, monedaActual)}`);
      return router.push("/");
    }
    if (edicion) {
      const r = await editar(edicion.id, datos);
      setEnviando(false);
      if (!r.ok) return void toast.error(r.error);
      toast("Guardado");
      return router.push(edicion.volverA);
    }
    clave.current ??= crypto.randomUUID();
    const r = await registrar(datos, clave.current);
    setEnviando(false);
    if (!r.ok) return void toast.error(r.error);
    if (cuentaId) localStorage.setItem(claveCuenta(tipo), cuentaId);
    toast("Cargado", {
      duration: 8000, // tiempo de sobra para "Deshacer"
      action: {
        label: "Deshacer",
        onClick: async () => {
          const d = await deshacer(r.dato);
          if (d.ok) toast("Listo, lo borré.");
          else toast.error(d.error);
          router.refresh();
        },
      },
    });
    router.push("/");
  }

  async function borrar() {
    if (!edicion || borrando) return;
    if (!confirm("¿Borrar este movimiento? No se puede deshacer.")) return;
    setBorrando(true);
    const r = await deshacer(edicion.id);
    setBorrando(false);
    if (!r.ok) return void toast.error(r.error);
    toast("Listo, lo borré.");
    router.push(edicion.volverA);
  }

  const offsetTeclado = useOffsetTeclado();

  return (
    <div className="space-y-6 pb-24">
      <header className="flex items-center justify-between">
        <h1 className="titulo text-marca">{borrador ? "Corregir" : edicion ? "Editar" : "Cargar"}</h1>
        {borrador ? (
          <button type="button" onClick={borrador.alCerrar} aria-label="Cerrar" className="presionable -mr-2 grid size-11 place-items-center rounded-full text-muted-foreground">
            <X className="size-6" />
          </button>
        ) : (
          <Link href={edicion?.volverA ?? "/"} aria-label="Cerrar" className="presionable -mr-2 grid size-11 place-items-center rounded-full text-muted-foreground">
            <X className="size-6" />
          </Link>
        )}
      </header>

      <div role="radiogroup" aria-label="Tipo de movimiento" className="grid grid-cols-3 gap-2">
        {TIPOS.filter((t) => !(edicion || borrador) || t.tipo !== "arqueo").map((t) => (
          <button
            key={t.tipo}
            type="button"
            role="radio"
            aria-checked={tipo === t.tipo}
            onClick={() => cambiarTipo(t.tipo)}
            className={cn(
              "presionable flex h-[68px] flex-col items-center justify-center gap-1 rounded-[var(--radius-boton)] border text-[13px] font-medium",
              tipo === t.tipo ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
            )}
          >
            <IconoTipo tipo={t.tipo} size={24} />
            {t.nombre}
          </button>
        ))}
      </div>

      <CampoMonto
        moneda={monedaActual}
        valor={monto}
        onCambio={(v) => {
          setMonto(v);
          setPartes(null);
        }}
        etiqueta={tipo === "arqueo" ? "Cuánto contaste" : tipo === "gasto_compartido" ? "Total que pagaste" : "Monto"}
      />

      {tipo === "gasto" && c.fijos.length > 0 && (
        <Campo titulo="¿Es un gasto fijo?">
          <FilaChips>
            {c.fijos.map((f) => (
              <Chip key={f.id} seleccionado={fijoId === f.id} onClick={() => elegirFijo(f.id)}>
                {f.nombre}
              </Chip>
            ))}
          </FilaChips>
        </Campo>
      )}

      {tipo !== "debo" && (
        <Campo titulo={tipo === "transferencia" ? "Desde" : tipo === "arqueo" ? "Qué cuenta contaste" : "Cuenta"}>
          <FilaChips>
            {c.cuentas.map((x) => (
              <Chip key={x.id} seleccionado={cuentaId === x.id} onClick={() => {
                  setCuentaId(x.id);
                  setCuentaElegida(true);
                }}>
                {x.nombre}
              </Chip>
            ))}
          </FilaChips>
        </Campo>
      )}

      {tipo === "arqueo" && cuenta && (
        <div className="space-y-2 rounded-[var(--radius-lista)] bg-card px-4 py-3">
          <Fila etiqueta="La app dice">
            <Monto valor={cuenta.saldo} moneda={monedaActual} />
          </Fila>
          {valido(monto) && (
            <Fila etiqueta="Diferencia">
              <Monto
                valor={deCentavos(totalC - centavos(cuenta.saldo))}
                moneda={monedaActual}
                tono={totalC === centavos(cuenta.saldo) ? "neutro" : totalC > centavos(cuenta.saldo) ? "ingreso" : "gasto"}
              />
            </Fila>
          )}
        </div>
      )}

      {tipo === "transferencia" && (
        <>
          <Campo titulo="Hacia">
            <FilaChips>
              {c.cuentas
                .filter((x) => x.id !== cuentaId)
                .map((x) => (
                  <Chip key={x.id} seleccionado={destinoId === x.id} onClick={() => setDestinoId(x.id)}>
                    {x.nombre}
                  </Chip>
                ))}
            </FilaChips>
          </Campo>
          {cambiaMoneda && destino && (
            <Campo titulo="Cuánto llegó">
              <div className="rounded-[var(--radius-lista)] bg-card px-2">
                <CampoMonto moneda={destino.moneda as Moneda} valor={montoDestino} onCambio={setMontoDestino} etiqueta="Cuánto llegó" />
              </div>
              {valido(monto) && valido(montoDestino) && <Cotizacion desde={cuenta!.moneda as Moneda} monto={monto} llega={montoDestino} />}
            </Campo>
          )}
        </>
      )}

      {tipo === "debo" && (
        <Campo titulo="Moneda">
          <FilaChips>
            {(["ARS", "USD"] as const).map((m) => (
              <Chip key={m} seleccionado={moneda === m} onClick={() => setMoneda(m)}>
                {m === "ARS" ? "Pesos" : "Dólares"}
              </Chip>
            ))}
          </FilaChips>
        </Campo>
      )}

      {(tipo === "gasto_compartido" || UNA_PERSONA.has(tipo)) && (
        <Campo titulo={tipo === "gasto_compartido" ? "Con quién" : tipo === "debo" || tipo === "le_pague" ? "A quién" : "Quién"}>
          <SelectorPersonas existentes={c.personas} elegidas={personas} onAlternar={alternarPersona} />
        </Campo>
      )}

      {tipo === "gasto_compartido" && personas.length > 0 && totalC > 0 && (
        <Campo titulo="Reparto">
          <div className="divide-y divide-border rounded-[var(--radius-lista)] bg-card">
            <FilaParte
              nombre="Mi parte"
              valor={miParte ?? aTexto(miParteC)}
              onCambio={(v) => {
                setMiParte(v);
                setPartes(null);
              }}
            />
            {personas.map((p, i) => (
              <FilaParte
                key={p.nombre}
                nombre={p.nombre}
                valor={partes?.[i] ?? aTexto(partesC[i] ?? 0)}
                onCambio={(v) => setPartes((partes ?? partesC.map(aTexto)).map((t, j) => (j === i ? v : t)))}
              />
            ))}
          </div>
          {faltaRepartir !== 0 && (
            <p className="mt-2 px-1 text-[13px] text-pendiente">
              {faltaRepartir > 0 ? "Falta repartir " : "Te pasaste por "}
              {formatearMonto(deCentavos(Math.abs(faltaRepartir)), monedaActual)}
            </p>
          )}
        </Campo>
      )}

      {(tipo === "gasto" || tipo === "gasto_compartido" || tipo === "ingreso" || tipo === "debo") && (
        <Campo titulo={tipo === "ingreso" ? "De dónde vino" : "Categoría"}>
          <GrillaCategorias categorias={categoriasTipo} valor={categoriaId} onCambio={setCategoriaId} />
        </Campo>
      )}

      {esFreelance && (
        <Campo titulo="Cliente">
          <input
            list="clientes"
            value={cliente}
            onChange={(e) => setCliente(e.target.value)}
            placeholder="Nombre del cliente"
            autoComplete="off"
            className="h-12 w-full rounded-[var(--radius-boton)] border border-border bg-card px-4 text-base outline-none focus:border-primary"
          />
          <datalist id="clientes">
            {c.clientes.map((x) => (
              <option key={x.id} value={x.nombre} />
            ))}
          </datalist>
        </Campo>
      )}

      {tipo !== "arqueo" && (
      <div className={porQue ? "flex flex-col gap-4" : "grid grid-cols-[auto_1fr] gap-3"}>
        <label className="space-y-1.5">
          <span className="etiqueta block px-1">Fecha</span>
          <input
            type="date"
            value={fecha}
            max={hoy}
            onChange={(e) => setFecha(e.target.value || hoy)}
            className="h-12 rounded-[var(--radius-boton)] border border-border bg-card px-3 text-base outline-none focus:border-primary"
          />
        </label>
        <label className={porQue ? "order-first block space-y-1.5" : "space-y-1.5"}>
          <span className="etiqueta block px-1">{porQue ? "Por qué" : "Detalle"}</span>
          <input
            value={detalle}
            onChange={(e) => setDetalle(e.target.value)}
            placeholder={porQue ? "Ej: entradas del recital" : "Opcional"}
            maxLength={200}
            enterKeyHint="done"
            className="h-12 w-full rounded-[var(--radius-boton)] border border-border bg-card px-4 text-base outline-none focus:border-primary"
          />
        </label>
      </div>
      )}

      {edicion && (
        <Button type="button" variant="ghost" className="h-12 w-full text-base text-gasto" disabled={borrando} onClick={borrar}>
          {borrando ? "Borrando…" : "Borrar movimiento"}
        </Button>
      )}

      <div
        className="material pb-seguro fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-[var(--barra)] backdrop-blur-xl backdrop-saturate-150"
        style={{ transform: offsetTeclado ? `translateY(-${offsetTeclado}px)` : undefined }}
      >
        <div className="mx-auto max-w-[430px] px-4 py-3">
          {monto && (falta || faltaTransferencia) && (
            <p className="etiqueta mb-2 text-center" aria-live="polite">
              {faltaTransferencia ?? falta}
            </p>
          )}
          <Button type="button" size="lg" className="h-12 w-full text-base" disabled={!listo || enviando} onClick={guardar}>
            {borrador ? "Listo" : enviando ? "Guardando…" : tipo === "arqueo" ? "Guardar arqueo" : edicion ? "Guardar cambios" : "Guardar"}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** En iOS el teclado tapa lo fijo abajo: corremos la barra lo que ocupa el teclado (visualViewport). */
function useOffsetTeclado() {
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const medir = () => setOffset(Math.max(0, window.innerHeight - vv.height - vv.offsetTop));
    vv.addEventListener("resize", medir);
    vv.addEventListener("scroll", medir);
    return () => {
      vv.removeEventListener("resize", medir);
      vv.removeEventListener("scroll", medir);
    };
  }, []);
  return offset;
}

function SelectorPersonas({
  existentes,
  elegidas,
  onAlternar,
}: {
  existentes: { id: string; nombre: string }[];
  elegidas: PersonaSel[];
  onAlternar: (p: PersonaSel) => void;
}) {
  const [nueva, setNueva] = useState<string | null>(null);
  const nuevas = elegidas.filter((p) => !p.id);
  const elegida = (nombre: string) => elegidas.some((p) => p.nombre.toLowerCase() === nombre.toLowerCase());

  function agregar() {
    const nombre = nueva?.trim();
    setNueva(null);
    if (!nombre) return;
    const existente = existentes.find((x) => x.nombre.toLowerCase() === nombre.toLowerCase());
    if (!elegida(nombre)) onAlternar(existente ?? { nombre });
  }

  return (
    <div className="flex flex-wrap gap-2">
      {[...existentes, ...nuevas].map((p) => (
        <Chip key={p.nombre} seleccionado={elegida(p.nombre)} onClick={() => onAlternar(p)}>
          {p.nombre}
        </Chip>
      ))}
      {nueva === null ? (
        <Chip onClick={() => setNueva("")} className="border-dashed text-muted-foreground">
          + Nueva
        </Chip>
      ) : (
        <form
          className="flex w-full gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            agregar();
          }}
        >
          <input
            autoFocus
            value={nueva}
            onChange={(e) => setNueva(e.target.value)}
            onBlur={agregar}
            placeholder="Nombre"
            enterKeyHint="done"
            maxLength={60}
            className="h-11 flex-1 rounded-full border border-primary bg-card px-4 text-base outline-none"
          />
        </form>
      )}
    </div>
  );
}

function FilaParte({ nombre, valor, onCambio }: { nombre: string; valor: string; onCambio: (v: string) => void }) {
  return (
    <label className="flex min-h-12 items-center justify-between gap-3 px-4">
      <span className="text-[15px]">{nombre}</span>
      <input
        inputMode="decimal"
        value={valor}
        onChange={(e) => onCambio(e.target.value.replace(/\./g, ",").replace(/[^\d,]/g, "").replace(/(,.*?),/g, "$1"))}
        className="w-28 bg-transparent text-right text-base font-medium tabular-nums outline-none focus:text-primary"
      />
    </label>
  );
}

function Cotizacion({ desde, monto, llega }: { desde: Moneda; monto: string; llega: string }) {
  // Solo para mostrar: cuántos pesos por dólar salió la operación.
  const sale = centavos(aDecimal(monto));
  const entra = centavos(aDecimal(llega));
  const pesosPorDolar = desde === "ARS" ? sale / entra : entra / sale;
  return (
    <p className="etiqueta mt-2 px-1">
      Cotización: {formatearMonto(pesosPorDolar.toFixed(2), "ARS")} por dólar
    </p>
  );
}

function Campo({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="etiqueta px-1">{titulo}</h2>
      {children}
    </section>
  );
}

function FilaChips({ children }: { children: React.ReactNode }) {
  return <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">{children}</div>;
}

function Fila({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="etiqueta">{etiqueta}</span>
      {children}
    </div>
  );
}
