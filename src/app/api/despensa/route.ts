import type { NextRequest } from "next/server";

import { errorPeticion, leerJson, sinCache, sinSesion } from "@/lib/api";
import { anadirADespensa, listarDespensa } from "@/lib/datos";
import { CATEGORIAS, esUno, type Categoria } from "@/lib/tipos";

export async function GET() {
  const denegado = await sinSesion();
  if (denegado) return denegado;
  return Response.json({ despensa: await listarDespensa() }, sinCache);
}

/** Body: { productos: [{ nombre, categoria? }] } */
export async function POST(request: NextRequest) {
  const denegado = await sinSesion();
  if (denegado) return denegado;
  const body = await leerJson(request);
  const productos = body?.productos;
  if (!Array.isArray(productos) || productos.length === 0 || productos.length > 100) {
    return errorPeticion("Petición no válida");
  }
  const limpios: { nombre: string; categoria: Categoria }[] = [];
  for (const p of productos) {
    if (typeof p !== "object" || p === null || typeof p.nombre !== "string") {
      return errorPeticion("Producto no válido");
    }
    limpios.push({
      nombre: p.nombre,
      categoria: esUno(CATEGORIAS, p.categoria) ? p.categoria : "DESPENSA",
    });
  }
  await anadirADespensa(limpios);
  return Response.json({ despensa: await listarDespensa() });
}
