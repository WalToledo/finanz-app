import Link from "next/link";
import { Button } from "@/components/ui/button";

export function EstadoVacio({ texto, accion, href }: { texto: string; accion: string; href: string }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-5 text-center">
      <p className="cuerpo text-muted-foreground">{texto}</p>
      <Button asChild variant="outline" className="h-11 rounded-[var(--radius-boton)] px-5 text-[15px]">
        <Link href={href}>{accion}</Link>
      </Button>
    </div>
  );
}
