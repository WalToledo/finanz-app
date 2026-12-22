import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { BotonGoogle } from "./boton-google";

export const metadata = { title: "Entrar · Finanzas" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="pt-seguro pb-seguro mx-auto flex min-h-dvh w-full max-w-[430px] flex-col px-6">
      <div className="flex flex-1 flex-col justify-center">
        <h1 className="text-[56px] leading-none font-semibold tracking-[-0.045em] text-marca">
          Finanzas<span className="text-primary">.</span>
        </h1>
        <p className="cuerpo mt-3 text-muted-foreground">Tu plata, al día.</p>
      </div>
      <div className="space-y-3 pb-8">
        <Suspense fallback={<BotonGoogle />}>
          <Acceso searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

// Lee la sesión y el ?error= por request, por eso va dentro de Suspense.
async function Acceso({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  if (await auth.api.getSession({ headers: await headers() })) redirect("/");
  const { error } = await searchParams;
  return (
    <>
      {error && (
        <p role="alert" className="rounded-[var(--radius-boton)] bg-gasto/10 px-4 py-3 text-[15px] text-gasto">
          {error === "mail_sin_acceso"
            ? "Ese mail no tiene acceso."
            : error === "access_denied"
              ? "Cancelaste el ingreso con Google."
              : "No se pudo entrar. Probá de nuevo."}
        </p>
      )}
      <BotonGoogle />
    </>
  );
}
