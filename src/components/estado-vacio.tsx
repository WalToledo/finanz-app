import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Emoji } from "@/components/emoji";

export function EstadoVacio({ texto, accion, href, emoji }: { texto: string; accion: string; href: string; emoji?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-5 text-center">
      {emoji && <Emoji e={emoji} tamano={40} />}
      <p className="cuerpo text-muted-foreground">{texto}</p>
      <Button asChild variant="outline" className="h-11 rounded-[var(--radius-boton)] px-5 text-[15px]">
        <Link href={href}>{accion}</Link>
      </Button>
    </div>
  );
}
