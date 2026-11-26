import type { NextRequest } from "next/server";

import { errorPeticion, leerJson, sinSesion } from "@/lib/api";
import { cambiarActivoDespensa, listarDespensa } from "@/lib/datos";

/** Body: { activo: boolean } — quitar de la despensa = activo false. */
export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/despensa/[id]">) {
  const denegado = await sinSesion();
  if (denegado) return denegado;
  const id = Number((await ctx.params).id);
  const body = await leerJson(request);
  if (!Number.isInteger(id) || typeof body?.activo !== "boolean") {
    return errorPeticion("Petición no válida");
  }
  try {
    await cambiarActivoDespensa(id, body.activo);
  } catch {
    return errorPeticion("Producto no encontrado", 404);
  }
  return Response.json({ despensa: await listarDespensa() });
}
