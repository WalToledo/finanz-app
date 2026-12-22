"use client";

import { conEmoji } from "@/components/emoji";
import { cn } from "@/lib/utils";

export function Chip({
  seleccionado = false,
  emoji,
  children,
  className,
  ...props
}: React.ComponentProps<"button"> & { seleccionado?: boolean; emoji?: string }) {
  return (
    <button
      type="button"
      aria-pressed={seleccionado}
      className={cn(
        "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-[15px] font-medium",
        seleccionado
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-foreground",
        className,
      )}
      {...props}
    >
      {emoji && <span aria-hidden className="flex">{conEmoji(emoji, 18)}</span>}
      {children}
    </button>
  );
}
