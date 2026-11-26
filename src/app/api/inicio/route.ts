import { sinCache, sinSesion } from "@/lib/api";
import { obtenerInicio } from "@/lib/datos";

export async function GET() {
  const denegado = await sinSesion();
  if (denegado) return denegado;
  return Response.json(await obtenerInicio(), sinCache);
}
