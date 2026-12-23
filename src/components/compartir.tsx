"use client";

import { ShareNetwork } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** Abre la hoja de compartir del iPhone (WhatsApp…); si no hay, copia el texto. */
export function Compartir({ texto }: { texto: string }) {
  async function mandar() {
    try {
      if (navigator.share) await navigator.share({ text: texto });
      else {
        await navigator.clipboard.writeText(texto);
        toast("Copiado");
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) toast.error("No se pudo compartir.");
    }
  }
  return (
    <Button type="button" variant="outline" className="h-11 w-full rounded-[var(--radius-boton)] text-[15px]" onClick={mandar}>
      <ShareNetwork size={18} /> Mandar
    </Button>
  );
}
