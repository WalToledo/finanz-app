"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function BotonSalir() {
  const router = useRouter();
  return (
    <Button
      variant="outline"
      className="presionable h-12 w-full rounded-[var(--radius-boton)] text-[15px] text-gasto"
      onClick={async () => {
        await authClient.signOut();
        router.replace("/login");
      }}
    >
      Salir
    </Button>
  );
}
