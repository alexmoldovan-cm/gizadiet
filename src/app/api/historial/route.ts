import type { NextRequest } from "next/server";

import { sinCache, sinSesion } from "@/lib/api";
import { obtenerHistorial } from "@/lib/datos";
import { leerFiltrosHistorial } from "@/lib/filtros";

export async function GET(request: NextRequest) {
  const denegado = await sinSesion();
  if (denegado) return denegado;
  const filtros = leerFiltrosHistorial(request.nextUrl.searchParams);
  return Response.json(await obtenerHistorial(filtros), sinCache);
}
