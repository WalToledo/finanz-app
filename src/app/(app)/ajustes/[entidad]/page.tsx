import Link from "next/link";
import { notFound } from "next/navigation";
import { CaretLeft } from "@phosphor-icons/react/ssr";
import { db } from "@/lib/db";
import { formatearFecha, formatearMonto, type Moneda } from "@/lib/formato";
import { obtenerUsuario } from "@/lib/sesion";
import { esEntidad, type Entidad } from "@/lib/validaciones";
import { Abm, type Campo, type Fila } from "./abm";
import { conCarga } from "@/components/esqueleto";

const TITULO: Record<Entidad, string> = {
  cuentas: "Cuentas",
  categorias: "Categorías",
  personas: "Personas",
  clientes: "Clientes",
  fijos: "Gastos fijos",
  meta: "Meta",
};

// Rutas conocidas: así el título y la descripción salen en el <head> estático.
export const generateStaticParams = () => Object.keys(TITULO).map((entidad) => ({ entidad }));

export async function generateMetadata({ params }: PageProps<"/ajustes/[entidad]">) {
  const { entidad } = await params;
  const nombre = esEntidad(entidad) ? TITULO[entidad] : "Ajustes";
  return { title: `${nombre} · Finanzas`, description: `${nombre}: crear, editar y archivar.` };
}

const MONEDAS = [
  { valor: "ARS", texto: "Pesos" },
  { valor: "USD", texto: "Dólares" },
];
/** "2181.59" → "2181,59" para el input. */
const aTexto = (v: string | number | null | undefined) => (v === null || v === undefined ? "" : String(v).replace(".", ","));

async function configuracion(entidad: Entidad, userId: string) {
  switch (entidad) {
    case "cuentas": {
      const filas = await db.selectFrom("cuentas").selectAll().where("user_id", "=", userId).where("activa", "=", true).orderBy("orden").execute();
      return {
        nuevo: "+ Nueva cuenta",
        textoArchivar: "Archivar cuenta",
        campos: [
          { nombre: "nombre", etiqueta: "Nombre", tipo: "texto" },
          { nombre: "icono", etiqueta: "Ícono (emoji)", tipo: "emoji", opcional: true },
          { nombre: "moneda", etiqueta: "Moneda", tipo: "opciones", opciones: MONEDAS, soloAlCrear: true },
          { nombre: "orden", etiqueta: "Orden", tipo: "numero", opcional: true },
        ],
        filas: filas.map((c) => ({
          id: c.id,
          titulo: c.nombre,
          subtitulo: c.moneda === "USD" ? "Dólares" : "Pesos",
          icono: c.icono ?? "🏦",
          valores: { nombre: c.nombre, icono: c.icono ?? "", moneda: c.moneda, orden: String(c.orden) },
        })),
      };
    }
    case "categorias": {
      const filas = await db.selectFrom("categorias").selectAll().where("user_id", "=", userId).where("activa", "=", true).orderBy("tipo").orderBy("orden").execute();
      return {
        nuevo: "+ Nueva categoría",
        textoArchivar: "Archivar categoría",
        campos: [
          { nombre: "nombre", etiqueta: "Nombre", tipo: "texto" },
          { nombre: "tipo", etiqueta: "Tipo", tipo: "opciones", soloAlCrear: true, opciones: [{ valor: "gasto", texto: "Gasto" }, { valor: "ingreso", texto: "Ingreso (fuente)" }] },
          { nombre: "icono", etiqueta: "Ícono (emoji)", tipo: "emoji", opcional: true },
          { nombre: "color", etiqueta: "Color", tipo: "color" },
          { nombre: "orden", etiqueta: "Orden", tipo: "numero", opcional: true },
        ],
        filas: filas.map((c) => ({
          id: c.id,
          titulo: c.nombre,
          subtitulo: c.tipo === "gasto" ? "Gasto" : "Ingreso",
          icono: c.icono ?? "•",
          color: c.color ?? undefined,
          valores: { nombre: c.nombre, tipo: c.tipo, icono: c.icono ?? "", color: c.color ?? "", orden: String(c.orden) },
        })),
      };
    }
    case "personas":
    case "clientes": {
      const filas =
        entidad === "personas"
          ? await db.selectFrom("personas").select(["id", "nombre"]).where("user_id", "=", userId).where("activa", "=", true).orderBy("nombre").execute()
          : await db.selectFrom("clientes").select(["id", "nombre"]).where("user_id", "=", userId).orderBy("nombre").execute();
      return {
        nuevo: entidad === "personas" ? "+ Nueva persona" : "+ Nuevo cliente",
        textoArchivar: entidad === "personas" ? "Archivar persona" : "Borrar cliente",
        campos: [{ nombre: "nombre", etiqueta: "Nombre", tipo: "texto" }],
        filas: filas.map((p) => ({ id: p.id, titulo: p.nombre, icono: entidad === "personas" ? "🙂" : "🧑‍💻", valores: { nombre: p.nombre } })),
      };
    }
    case "fijos": {
      const [filas, cuentas, categorias] = await Promise.all([
        db
          .selectFrom("gastos_fijos as f")
          .leftJoin("cuentas as c", "c.id", "f.cuenta_id")
          .select(["f.id", "f.nombre", "f.monto_aprox", "f.dia_pago", "f.cuenta_id", "f.categoria_id", "c.moneda", "c.nombre as cuenta"])
          .where("f.user_id", "=", userId)
          .where("f.activo", "=", true)
          .orderBy("f.dia_pago")
          .execute(),
        db.selectFrom("cuentas").select(["id", "nombre", "icono"]).where("user_id", "=", userId).where("activa", "=", true).orderBy("orden").execute(),
        db.selectFrom("categorias").select(["id", "nombre", "icono"]).where("user_id", "=", userId).where("activa", "=", true).where("tipo", "=", "gasto").orderBy("orden").execute(),
      ]);
      return {
        nuevo: "+ Nuevo gasto fijo",
        textoArchivar: "Dejar de pagarlo",
        campos: [
          { nombre: "nombre", etiqueta: "Nombre", tipo: "texto" },
          { nombre: "monto_aprox", etiqueta: "Monto aproximado", tipo: "monto", opcional: true },
          { nombre: "dia_pago", etiqueta: "Día de pago", tipo: "numero", opcional: true },
          { nombre: "cuenta_id", etiqueta: "Cuenta", tipo: "opciones", opcional: true, opciones: cuentas.map((c) => ({ valor: c.id, texto: `${c.icono ?? ""} ${c.nombre}` })) },
          { nombre: "categoria_id", etiqueta: "Categoría", tipo: "opciones", opcional: true, opciones: categorias.map((c) => ({ valor: c.id, texto: `${c.icono ?? ""} ${c.nombre}` })) },
        ],
        filas: filas.map((f) => ({
          id: f.id,
          titulo: f.nombre,
          subtitulo: [f.monto_aprox && formatearMonto(f.monto_aprox, (f.moneda ?? "ARS") as Moneda), f.dia_pago && `día ${f.dia_pago}`, f.cuenta]
            .filter(Boolean)
            .join(" · "),
          icono: "📌",
          color: "var(--fijo)",
          valores: {
            nombre: f.nombre,
            monto_aprox: aTexto(f.monto_aprox),
            dia_pago: aTexto(f.dia_pago),
            cuenta_id: f.cuenta_id ?? "",
            categoria_id: f.categoria_id ?? "",
          },
        })),
      };
    }
    case "meta": {
      const m = await db.selectFrom("metas").selectAll().where("user_id", "=", userId).where("activa", "=", true).executeTakeFirst();
      return {
        nuevo: m ? undefined : "+ Nueva meta",
        textoArchivar: "Archivar meta",
        campos: [
          { nombre: "nombre", etiqueta: "Nombre", tipo: "texto" },
          { nombre: "objetivo", etiqueta: "Objetivo", tipo: "monto" },
          { nombre: "moneda", etiqueta: "Moneda", tipo: "opciones", opciones: MONEDAS },
          { nombre: "fecha_limite", etiqueta: "Fecha límite", tipo: "fecha" },
          { nombre: "ahorro_planeado", etiqueta: "Cuánto pensás ahorrar por mes", tipo: "monto", opcional: true },
        ],
        filas: m
          ? [
              {
                id: m.id,
                titulo: `${m.nombre}: ${formatearMonto(m.objetivo, m.moneda)}`,
                subtitulo: `Hasta el ${formatearFecha(m.fecha_limite)}`,
                icono: "🎯",
                color: "var(--meta)",
                valores: {
                  nombre: m.nombre,
                  objetivo: aTexto(m.objetivo),
                  moneda: m.moneda,
                  fecha_limite: m.fecha_limite,
                  ahorro_planeado: aTexto(m.ahorro_planeado),
                },
              },
            ]
          : [],
      };
    }
  }
}

async function CatalogoPage({ params }: PageProps<"/ajustes/[entidad]">) {
  const [usuario, { entidad }] = await Promise.all([obtenerUsuario(), params]);
  if (!esEntidad(entidad)) notFound();
  const c = await configuracion(entidad, usuario.id);
  return (
    <div className="space-y-5">
      <header className="flex items-center gap-1">
        <Link href="/ajustes" aria-label="Volver a Más" className="presionable -ml-3 grid size-11 place-items-center text-primary">
          <CaretLeft className="size-6" />
        </Link>
        <h1 className="titulo text-marca">{TITULO[entidad]}</h1>
      </header>
      <Abm entidad={entidad} filas={c.filas as Fila[]} campos={c.campos as Campo[]} nuevo={c.nuevo} textoArchivar={c.textoArchivar} />
      {entidad === "meta" && <p className="etiqueta px-4">El ahorro se mide con el saldo de tus cuentas en la moneda de la meta.</p>}
    </div>
  );
}

export default conCarga(CatalogoPage);
