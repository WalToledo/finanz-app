import { catalogos } from "@/lib/consultas/catalogos";
import { hoyAR } from "@/lib/fecha";
import { obtenerUsuario } from "@/lib/sesion";
import { vozDisponible } from "@/lib/gemini";
import { FormularioCarga } from "./formulario-carga";
import { CargarConVoz } from "./voz";
import { aTexto, esTipoUI, type Inicial } from "./tipos";
import { conCarga } from "@/components/esqueleto";

export const metadata = { title: "Cargar · Finanzas" };

const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Links que precargan Cargar: ?tipo=me_devolvieron&persona=<id>&monto=1500.50&moneda=USD o ?fijo=<id>. */
async function CargarPage({ searchParams }: PageProps<"/cargar">) {
  const usuario = await obtenerUsuario();
  const [c, q] = await Promise.all([catalogos(usuario.id), searchParams]);
  const tipo = uno(q.tipo);
  const monto = uno(q.monto);
  const persona = c.personas.find((p) => p.id === uno(q.persona));
  const fijo = c.fijos.find((f) => f.id === uno(q.fijo));

  const inicial: Inicial = { tipo: fijo ? "gasto" : esTipoUI(tipo) ? tipo : "gasto" };
  if (monto && /^\d{1,12}(\.\d{1,2})?$/.test(monto) && /[1-9]/.test(monto)) inicial.monto = aTexto(monto);
  if (persona) inicial.personas = [persona];
  // Devolución en dólares: arranca en una cuenta de esa moneda.
  const moneda = uno(q.moneda);
  const cuentaMoneda = c.cuentas.find((x) => x.moneda === moneda);
  if (cuentaMoneda && c.cuentas[0]?.moneda !== moneda) inicial.cuentaId = cuentaMoneda.id;
  if (fijo) {
    inicial.fijoId = fijo.id;
    if (fijo.monto_aprox && !inicial.monto) inicial.monto = aTexto(fijo.monto_aprox);
    if (fijo.cuenta_id) inicial.cuentaId = fijo.cuenta_id;
    if (fijo.categoria_id) inicial.categoriaId = fijo.categoria_id;
  }
  // La voz aparece solo si está configurada la key de Gemini (en el servidor).
  if (vozDisponible()) return <CargarConVoz c={c} inicial={inicial} hoy={hoyAR()} />;
  return <FormularioCarga c={c} inicial={inicial} hoy={hoyAR()} />;
}

export default conCarga(CargarPage);
