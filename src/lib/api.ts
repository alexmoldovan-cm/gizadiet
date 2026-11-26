import "server-only";

import { cookies } from "next/headers";

import { COOKIE_SESION, sesionValida } from "./sesion";

/**
 * El proxy ya protege /api, pero cada ruta vuelve a comprobar la sesión cerca
 * de los datos (por si algún día cambia el matcher).
 */
export async function sinSesion(): Promise<Response | null> {
  const valor = (await cookies()).get(COOKIE_SESION)?.value;
  if (await sesionValida(valor)) return null;
  return Response.json({ error: "Hace falta el PIN" }, { status: 401 });
}

export function errorPeticion(mensaje: string, status = 400): Response {
  return Response.json({ error: mensaje }, { status });
}

export async function leerJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const json: unknown = await request.json();
    return typeof json === "object" && json !== null && !Array.isArray(json)
      ? (json as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export const sinCache = { headers: { "Cache-Control": "no-store" } };
