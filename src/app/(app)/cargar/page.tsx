import { catalogos } from "@/lib/consultas/catalogos";
import { obtenerUsuario } from "@/lib/sesion";
import { FormularioCarga } from "./formulario-carga";
import { TIPOS, type TipoUI } from "./tipos";

export const metadata = { title: "Cargar · Finanzas" };

/** Hoy en Argentina como YYYY-MM-DD (en-CA da ese formato). */
const hoyAR = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());

export default async function CargarPage({ searchParams }: PageProps<"/cargar">) {
  const usuario = await obtenerUsuario();
  const [c, { tipo }] = await Promise.all([catalogos(usuario.id), searchParams]);
  const inicial = TIPOS.find((t) => t.tipo === tipo)?.tipo ?? "gasto";
  return <FormularioCarga c={c} tipoInicial={inicial as TipoUI} hoy={hoyAR()} />;
}
