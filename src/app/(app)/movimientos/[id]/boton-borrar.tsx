"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deshacer } from "../../cargar/acciones";

export function BotonBorrar({ id }: { id: string }) {
  const router = useRouter();
  const [borrando, setBorrando] = useState(false);
  return (
    <Button
      type="button"
      variant="ghost"
      className="h-12 w-full text-base text-gasto"
      disabled={borrando}
      onClick={async () => {
        if (!confirm("¿Borrar este arqueo? El saldo vuelve a lo que decía la app.")) return;
        setBorrando(true);
        const r = await deshacer(id);
        setBorrando(false);
        if (!r.ok) return void toast.error(r.error);
        toast("Listo, lo borré.");
        router.push("/movimientos");
      }}
    >
      {borrando ? "Borrando…" : "Borrar arqueo"}
    </Button>
  );
}
