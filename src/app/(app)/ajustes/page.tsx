import { Proximamente } from "@/components/proximamente";
import { BotonSalir } from "./boton-salir";

export const metadata = { title: "Ajustes · Finanzas" };

export default function AjustesPage() {
  return (
    <>
      <Proximamente titulo="Ajustes" emoji="⚙️" fase={5} />
      <div className="mt-6">
        <BotonSalir />
      </div>
    </>
  );
}
