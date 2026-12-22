import { EstadoVacio } from "@/components/estado-vacio";
import { FilaLista, ListaAgrupada } from "@/components/lista-agrupada";
import { Monto } from "@/components/monto";
import { deudas } from "@/lib/consultas/movimientos";
import { obtenerUsuario } from "@/lib/sesion";
import { conCarga } from "@/components/esqueleto";

export const metadata = { title: "Personas · Finanzas" };

async function PersonasPage() {
  const usuario = await obtenerUsuario();
  const filas = await deudas(usuario.id);
  const teDeben = filas.filter((f) => Number(f.saldo) > 0);
  const debes = filas.filter((f) => Number(f.saldo) < 0);

  return (
    <div className="space-y-6">
      <h1 className="titulo text-marca">Personas</h1>
      {filas.length === 0 ? (
        <div className="rounded-[var(--radius-lista)] bg-card">
          <EstadoVacio emoji="🤝" texto="Nadie te debe y no le debés a nadie." accion="Cargar" href="/cargar?tipo=preste" />
        </div>
      ) : (
        <>
          {teDeben.length > 0 && (
            <ListaAgrupada titulo="Te deben">
              {teDeben.map((f) => (
                <FilaLista
                  key={f.persona_id + f.moneda}
                  href={`/personas/${f.persona_id}`}
                  icono="🤝"
                  color="var(--ingreso)"
                  titulo={f.nombre}
                  trailing={<Monto valor={f.saldo} moneda={f.moneda} tono="ingreso" tamano="sm" />}
                  chevron
                />
              ))}
            </ListaAgrupada>
          )}
          {debes.length > 0 && (
            <ListaAgrupada titulo="Les debés">
              {debes.map((f) => (
                <FilaLista
                  key={f.persona_id + f.moneda}
                  href={`/personas/${f.persona_id}`}
                  icono="🧾"
                  color="var(--gasto)"
                  titulo={f.nombre}
                  trailing={<Monto valor={f.saldo.replace("-", "")} moneda={f.moneda} tono="gasto" tamano="sm" />}
                  chevron
                />
              ))}
            </ListaAgrupada>
          )}
        </>
      )}
    </div>
  );
}

export default conCarga(PersonasPage);
