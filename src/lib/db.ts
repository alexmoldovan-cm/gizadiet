import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";

// Un solo cliente por proceso (en desarrollo, sobrevive a la recarga en caliente).
const globalParaPrisma = globalThis as unknown as { prisma?: PrismaClient };

function cliente(): PrismaClient {
  if (globalParaPrisma.prisma) return globalParaPrisma.prisma;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Falta la variable DATABASE_URL");
  const nuevo = new PrismaClient({ adapter: new PrismaPg({ connectionString, max: 3 }) });
  globalParaPrisma.prisma = nuevo;
  return nuevo;
}

/**
 * Se conecta la primera vez que se usa, no al importar el módulo: `next build`
 * importa las rutas para leer su configuración y no debe exigir DATABASE_URL.
 */
export const prisma = new Proxy({} as PrismaClient, {
  get(_destino, propiedad) {
    const c = cliente();
    const valor = Reflect.get(c, propiedad, c);
    return typeof valor === "function" ? valor.bind(c) : valor;
  },
});
