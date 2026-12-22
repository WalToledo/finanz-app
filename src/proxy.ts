import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { auth } from "@/lib/auth";

// Filtro rápido: solo mira si hay cookie. La sesión de verdad se valida en el servidor (obtenerUsuario).
export async function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  // Sin la cookie de caché (vence a diario), la renueva acá: los Server Components no pueden escribir cookies.
  if (!request.cookies.getAll().some((c) => c.name.endsWith("session_data"))) {
    const { headers } = await auth.api.getSession({ headers: request.headers, returnHeaders: true });
    const respuesta = NextResponse.next();
    for (const cookie of headers.getSetCookie()) respuesta.headers.append("set-cookie", cookie);
    return respuesta;
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!login|design|api/auth|api/cron|emoji|icon|apple-icon|manifest.webmanifest|_next/static|_next/image|favicon.ico|.*\\.[a-z0-9]+$).*)"],
};
