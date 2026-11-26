import type { NextRequest } from "next/server";

import { errorPeticion, leerJson, sinCache, sinSesion } from "@/lib/api";
import { cambiarEstadoItems, obtenerCompra } from "@/lib/datos";
import { ESTADOS, esUno } from "@/lib/tipos";

export async function GET(request: NextRequest) {
  const denegado = await sinSesion();
  if (denegado) return denegado;
  const rango = request.nextUrl.searchParams.get("rango") === "semana" ? "semana" : "manana";
  return Response.json(await obtenerCompra(rango), sinCache);
}

export async function PATCH(request: NextRequest) {
  const denegado = await sinSesion();
  if (denegado) return denegado;
  const body = await leerJson(request);
  const ids = body?.ids;
  if (
    !Array.isArray(ids) ||
    ids.length === 0 ||
    ids.length > 200 ||
    !ids.every((id) => Number.isInteger(id)) ||
    !esUno(ESTADOS, body?.estado)
  ) {
    return errorPeticion("Petición no válida");
  }
  const actualizados = await cambiarEstadoItems(ids as number[], body.estado);
  return Response.json({ actualizados });
}
