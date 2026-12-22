import { cn } from "@/lib/utils";

export const hexEmoji = (e: string) => [...e].map((c) => c.codePointAt(0)!.toString(16)).join("-");

/** Emoji de Fluent (servido por /emoji/[cp]) en vez del del sistema. */
export function Emoji({ e, tamano = 20, className }: { e: string; tamano?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- SVG chico y cacheado, no hace falta next/image
    <img
      src={`/emoji/${hexEmoji(e)}.svg`}
      alt=""
      width={tamano}
      height={tamano}
      draggable={false}
      className={cn("inline-block shrink-0 select-none align-[-0.15em]", className)}
    />
  );
}

/** Si es un emoji lo pinta con Fluent; si no (un número, "•"), lo deja como está. */
export function conEmoji(x: React.ReactNode, tamano?: number) {
  return typeof x === "string" && /\p{Extended_Pictographic}/u.test(x) ? <Emoji e={x} tamano={tamano} /> : x;
}
