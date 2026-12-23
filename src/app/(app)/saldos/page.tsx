import { conCarga } from "@/components/esqueleto";
import { db } from "@/lib/db";
import { vozDisponible } from "@/lib/gemini";
import { obtenerUsuario } from "@/lib/sesion";
import { FormularioSaldos } from "./formulario";

export const metadata = { title: "Actualizar saldos · Finanzas" };

async function SaldosPage() {
  const usuario = await obtenerUsuario();
  const filas = await db
    .selectFrom("v_saldos")
    .select(["cuenta_id", "nombre", "moneda", "saldo"])
    .where("user_id", "=", usuario.id)
    .orderBy("orden")
    .execute();
  // Las columnas de una vista salen nullable en los tipos; en v_saldos nunca son null.
  const cuentas = filas.flatMap((c) => (c.cuenta_id && c.nombre && c.moneda && c.saldo !== null ? [{ id: c.cuenta_id, nombre: c.nombre, moneda: c.moneda, saldo: c.saldo }] : []));

  return (
    <div className="space-y-5 pb-28">
      <header>
        <h1 className="titulo text-marca">Actualizar saldos</h1>
        <p className="cuerpo mt-1 text-muted-foreground">Escribí cuánto tenés ahora en cada cuenta. Solo se ajustan las que cambies.</p>
      </header>
      <FormularioSaldos cuentas={cuentas} puedeLeer={vozDisponible()} />
    </div>
  );
}

export default conCarga(SaldosPage);
