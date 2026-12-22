import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

/** Usuario logueado; si no hay sesión, manda a /login. */
// cache(): el layout y la página la piden en el mismo request; se resuelve una vez.
export const obtenerUsuario = cache(async () => {
  const sesion = await auth.api.getSession({ headers: await headers() });
  if (!sesion) redirect("/login");
  return sesion.user;
});
