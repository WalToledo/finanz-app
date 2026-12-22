import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// Filtro rápido: solo mira si hay cookie. La sesión de verdad se valida en el servidor (obtenerUsuario).
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!login|design|api/auth|api/cron|emoji|icon|apple-icon|manifest.webmanifest|_next/static|_next/image|favicon.ico|.*\\.[a-z0-9]+$).*)"],
};
