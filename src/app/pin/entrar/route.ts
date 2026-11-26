import type { NextRequest } from "next/server";

import { COOKIE_SESION, DURACION_SESION_S, crearValorSesion, pinCorrecto } from "@/lib/sesion";

/** Solo rutas internas: evita redirecciones a otros dominios. */
function destinoSeguro(volver: FormDataEntryValue | null): string {
  if (
    typeof volver !== "string" ||
    !volver.startsWith("/") ||
    volver.startsWith("//") ||
    volver.startsWith("/\\") ||
    volver.startsWith("/pin")
  ) {
    return "/";
  }
  return volver;
}

// Formulario HTML normal (funciona aunque la página no haya terminado de cargar el JS).
export async function POST(request: NextRequest) {
  const form = await request.formData();
  const volver = destinoSeguro(form.get("volver"));

  if (!(await pinCorrecto(String(form.get("pin") ?? "")))) {
    // Pequeña pausa para frenar intentos a ciegas.
    await new Promise((r) => setTimeout(r, 800));
    const url = new URL("/pin", request.url);
    url.searchParams.set("error", "1");
    if (volver !== "/") url.searchParams.set("volver", volver);
    return Response.redirect(url, 303);
  }

  const cookie = [
    `${COOKIE_SESION}=${await crearValorSesion()}`,
    "Path=/",
    `Max-Age=${DURACION_SESION_S}`,
    "HttpOnly",
    "SameSite=Lax",
    process.env.NODE_ENV === "production" ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
  return new Response(null, {
    status: 303,
    headers: { Location: new URL(volver, request.url).toString(), "Set-Cookie": cookie },
  });
}
