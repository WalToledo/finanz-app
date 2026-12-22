import { conEmoji } from "@/components/emoji";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function EstadoVacio({
  emoji,
  texto,
  accion,
  href,
}: {
  emoji: string;
  texto: string;
  accion: string;
  href: string;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      <span aria-hidden className="text-4xl">
        {conEmoji(emoji, 48)}
      </span>
      <p className="cuerpo max-w-[26ch] text-muted-foreground">{texto}</p>
      <Button asChild className="h-11 rounded-[var(--radius-boton)] px-5 text-[15px]">
        <Link href={href}>{accion}</Link>
      </Button>
    </div>
  );
}
