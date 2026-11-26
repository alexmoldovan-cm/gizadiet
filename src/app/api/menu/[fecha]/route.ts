import type { NextRequest } from "next/server";

import { errorPeticion, sinCache, sinSesion } from "@/lib/api";
import { obtenerMenu } from "@/lib/datos";
import { esFechaValida } from "@/lib/fechas";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/menu/[fecha]">) {
  const denegado = await sinSesion();
  if (denegado) return denegado;
  const { fecha } = await ctx.params;
  if (!esFechaValida(fecha)) return errorPeticion("Fecha no válida");
  return Response.json({ menu: await obtenerMenu(fecha) }, sinCache);
}
