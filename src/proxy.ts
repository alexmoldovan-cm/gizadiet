import { NextResponse, type NextRequest } from "next/server";

import { COOKIE_SESION, sesionValida } from "@/lib/sesion";

// Pide el PIN familiar antes de cualquier página o API.
export async function proxy(request: NextRequest) {
  const valida = await sesionValida(request.cookies.get(COOKIE_SESION)?.value);
  if (valida) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Hace falta el PIN" }, { status: 401 });
  }

  const destino = new URL("/pin", request.url);
  if (pathname !== "/") destino.searchParams.set("volver", pathname + search);
  return NextResponse.redirect(destino);
}

export const config = {
  matcher: [
    // Todo excepto la página del PIN, los estáticos y lo que pide el navegador
    // sin cookie (manifest e iconos de la PWA).
    "/((?!pin|_next/static|_next/image|favicon\\.(?:ico|svg)$|manifest\\.webmanifest$|apple-touch-icon\\.png$|icon-[\\w-]+\\.png$|logo[\\w-]*\\.(?:svg|png)$).*)",
  ],
};
