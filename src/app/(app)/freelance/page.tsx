import { ListaAgrupada, FilaLista } from "@/components/lista-agrupada";
import { Monto } from "@/components/monto";
import { datosFreelance } from "@/lib/consultas/freelance";
import { hoyAR } from "@/lib/fecha";
import { obtenerUsuario } from "@/lib/sesion";
import { Cobros } from "./cobros";
import { conCarga } from "@/components/esqueleto";

export const metadata = { title: "Freelance · Finanzas" };

async function FreelancePage() {
  const usuario = await obtenerUsuario();
  const d = await datosFreelance(usuario.id);
  return (
    <div className="space-y-6">
      <h1 className="titulo text-marca">Freelance</h1>
      <Cobros d={d} hoy={hoyAR()} />
      {d.ranking.length > 0 && (
        <ListaAgrupada titulo="Lo que entró este año, por cliente">
          {d.ranking.map((r, i) => (
            <FilaLista
              key={r.nombre + r.moneda}
              icono={String(i + 1)}
              color="var(--freelance)"
              titulo={r.nombre}
              trailing={<Monto valor={r.total} moneda={r.moneda} tamano="sm" />}
            />
          ))}
        </ListaAgrupada>
      )}
    </div>
  );
}

export default conCarga(FreelancePage);
