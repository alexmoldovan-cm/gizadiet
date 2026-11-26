import type { NextRequest } from "next/server";

import { errorPeticion, leerJson, sinSesion } from "@/lib/api";
import { valorarReceta, type CambioValoracion } from "@/lib/datos";
import { VALORACIONES, esUno } from "@/lib/tipos";

export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/recetas/[id]">) {
  const denegado = await sinSesion();
  if (denegado) return denegado;

  const id = Number((await ctx.params).id);
  const body = await leerJson(request);
  if (!Number.isInteger(id) || !body) return errorPeticion("Petición no válida");

  const cambio: CambioValoracion = {};
  if ("valoracion" in body) {
    if (body.valoracion !== null && !esUno(VALORACIONES, body.valoracion)) {
      return errorPeticion("Valoración no válida");
    }
    cambio.valoracion = body.valoracion;
  }
  if ("favorita" in body) {
    if (typeof body.favorita !== "boolean") return errorPeticion("favorita debe ser true/false");
    cambio.favorita = body.favorita;
  }
  if ("nota" in body) {
    if (body.nota !== null && typeof body.nota !== "string") return errorPeticion("Nota no válida");
    cambio.nota = body.nota === null ? null : body.nota.slice(0, 500);
  }

  try {
    return Response.json(await valorarReceta(id, cambio));
  } catch {
    return errorPeticion("Receta no encontrada", 404);
  }
}
