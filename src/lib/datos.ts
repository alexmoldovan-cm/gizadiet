import "server-only";

import { connection } from "next/server";

import { Prisma } from "@/generated/prisma/client";

import { prisma } from "./db";
import {
  aFechaDb,
  deFechaDb,
  domingoDeSemana,
  horaMadrid,
  hoyMadrid,
  sumarDias,
} from "./fechas";
import { normalizar } from "./normalizar";
import {
  CATEGORIAS,
  ESTADOS,
  TIPOS_RECETA,
  VALORACIONES,
  esUno,
  leerIngredientes,
  leerPasos,
  leerPasosRobot,
  type Categoria,
  type DatosCompra,
  type DatosHistorial,
  type DatosInicio,
  type Estado,
  type FiltrosHistorial,
  type Menu,
  type ProductoDespensa,
  type RangoCompra,
  type Receta,
  type ResumenMenu,
  type Valoracion,
} from "./tipos";

// Todas las lecturas se hacen en cada petición: un menú insertado por SQL tiene
// que aparecer sin volver a desplegar. connection() saca la lectura del
// prerenderizado de Next.

// ---------------------------------------------------------------- menús

const incluirRecetas = {
  recetas: true,
} satisfies Prisma.MenuInclude;

type MenuDb = Prisma.MenuGetPayload<{ include: typeof incluirRecetas }>;

function aReceta(r: MenuDb["recetas"][number]): Receta {
  return {
    id: r.id,
    tipo: esUno(TIPOS_RECETA, r.tipo) ? r.tipo : "CENA",
    nombre: r.nombre,
    tiempoMin: r.tiempoMin,
    proteinaPrincipal: r.proteinaPrincipal,
    verduras: r.verduras ?? [],
    ingredientes: leerIngredientes(r.ingredientes),
    pasos: leerPasos(r.pasos),
    pasosRobot: leerPasosRobot(r.pasosRobot),
    robotNota: r.robotNota,
    consejoTermo: r.consejoTermo,
    seguridad: r.seguridad,
    porQueEsCompleta: r.porQueEsCompleta,
    valoracion: esUno(VALORACIONES, r.valoracion) ? r.valoracion : null,
    favorita: r.favorita,
    nota: r.nota,
  };
}

function aMenu(m: MenuDb): Menu {
  return {
    id: m.id,
    fecha: deFechaDb(m.fecha),
    diaSemana: m.diaSemana,
    prepararNocheAnterior: m.prepararNocheAnterior,
    recetas: m.recetas
      .map(aReceta)
      .sort((a, b) => TIPOS_RECETA.indexOf(a.tipo) - TIPOS_RECETA.indexOf(b.tipo)),
  };
}

export async function obtenerMenu(fecha: string): Promise<Menu | null> {
  await connection();
  const m = await prisma.menu.findUnique({
    where: { fecha: aFechaDb(fecha) },
    include: incluirRecetas,
  });
  return m ? aMenu(m) : null;
}

export async function obtenerInicio(): Promise<DatosInicio> {
  await connection();
  const ahora = new Date();
  const hoy = hoyMadrid(ahora);
  const manana = sumarDias(hoy, 1);
  const [menus, ultimo] = await Promise.all([
    prisma.menu.findMany({
      where: { fecha: { in: [aFechaDb(hoy), aFechaDb(manana)] } },
      include: incluirRecetas,
    }),
    prisma.menu.findFirst({
      where: { fecha: { lte: aFechaDb(hoy) } },
      orderBy: { fecha: "desc" },
      select: { fecha: true },
    }),
  ]);
  const porFecha = new Map(menus.map((m) => [deFechaDb(m.fecha), aMenu(m)]));
  return {
    hoy,
    manana,
    hora: horaMadrid(ahora),
    menuHoy: porFecha.get(hoy) ?? null,
    menuManana: porFecha.get(manana) ?? null,
    ultimaFecha: ultimo ? deFechaDb(ultimo.fecha) : null,
  };
}

export async function obtenerReceta(id: number): Promise<(Receta & { fecha: string }) | null> {
  await connection();
  const r = await prisma.receta.findUnique({
    where: { id },
    include: { menu: { select: { fecha: true } } },
  });
  return r ? { ...aReceta(r), fecha: deFechaDb(r.menu.fecha) } : null;
}

export type CambioValoracion = {
  valoracion?: Valoracion | null;
  favorita?: boolean;
  nota?: string | null;
};

export async function valorarReceta(id: number, cambio: CambioValoracion) {
  const data: Prisma.RecetaUpdateInput = { valoradaEn: new Date() };
  if (cambio.valoracion !== undefined) data.valoracion = cambio.valoracion;
  if (cambio.favorita !== undefined) data.favorita = cambio.favorita;
  if (cambio.nota !== undefined) data.nota = cambio.nota?.trim() || null;
  const r = await prisma.receta.update({ where: { id }, data });
  return {
    id: r.id,
    valoracion: esUno(VALORACIONES, r.valoracion) ? r.valoracion : null,
    favorita: r.favorita,
    nota: r.nota,
  };
}

// ---------------------------------------------------------------- historial

export async function obtenerHistorial(filtros: FiltrosHistorial): Promise<DatosHistorial> {
  await connection();

  const condiciones: Prisma.Sql[] = [Prisma.sql`TRUE`];
  const q = filtros.q ? normalizar(filtros.q) : "";
  if (q) {
    const patron = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    condiciones.push(Prisma.sql`(
      r.nombre_normalizado LIKE ${patron}
      OR EXISTS (SELECT 1 FROM jsonb_array_elements(r.ingredientes) e
                 WHERE jsonb_typeof(e) = 'object' AND normalizar_texto(e->>'nombre') LIKE ${patron})
      OR EXISTS (SELECT 1 FROM unnest(r.verduras) v WHERE normalizar_texto(v) LIKE ${patron})
    )`);
  }
  if (filtros.tipo) condiciones.push(Prisma.sql`r.tipo = ${filtros.tipo}`);
  if (filtros.proteina) {
    condiciones.push(Prisma.sql`normalizar_texto(r.proteina_principal) = ${normalizar(filtros.proteina)}`);
  }
  if (filtros.favoritas) condiciones.push(Prisma.sql`r.favorita`);
  if (filtros.valoracion) condiciones.push(Prisma.sql`r.valoracion = ${filtros.valoracion}`);

  type Fila = {
    fecha: Date;
    dia_semana: string;
    id: number;
    tipo: string;
    nombre: string;
    proteina_principal: string;
    valoracion: string | null;
    favorita: boolean;
  };

  const [filas, proteinas] = await Promise.all([
    prisma.$queryRaw<Fila[]>`
      SELECT m.fecha, m.dia_semana, r.id, r.tipo, r.nombre, r.proteina_principal,
             r.valoracion, r.favorita
      FROM recetas r
      JOIN menus m ON m.id = r.menu_id
      WHERE ${Prisma.join(condiciones, " AND ")}
      ORDER BY m.fecha DESC, r.tipo ASC
      LIMIT 2000`,
    prisma.$queryRaw<{ proteina: string }[]>`
      SELECT DISTINCT lower(btrim(proteina_principal)) AS proteina
      FROM recetas
      ORDER BY 1`,
  ]);

  const menus: ResumenMenu[] = [];
  for (const f of filas) {
    const fecha = deFechaDb(f.fecha);
    let menu = menus.at(-1);
    if (!menu || menu.fecha !== fecha) {
      menu = { fecha, diaSemana: f.dia_semana, recetas: [] };
      menus.push(menu);
    }
    menu.recetas.push({
      id: f.id,
      tipo: esUno(TIPOS_RECETA, f.tipo) ? f.tipo : "CENA",
      nombre: f.nombre,
      proteinaPrincipal: f.proteina_principal,
      valoracion: esUno(VALORACIONES, f.valoracion) ? f.valoracion : null,
      favorita: f.favorita,
    });
  }

  return { menus, proteinas: proteinas.map((p) => p.proteina).filter(Boolean) };
}

// ---------------------------------------------------------------- compra

export function rangoCompra(rango: RangoCompra, hoy: string) {
  const desde = sumarDias(hoy, 1);
  return { desde, hasta: rango === "semana" ? domingoDeSemana(desde) : desde };
}

export async function obtenerCompra(rango: RangoCompra): Promise<DatosCompra> {
  await connection();
  const { desde, hasta } = rangoCompra(rango, hoyMadrid());
  const [items, despensa] = await Promise.all([
    prisma.itemCompra.findMany({
      where: { menu: { fecha: { gte: aFechaDb(desde), lte: aFechaDb(hasta) } } },
      include: { menu: { select: { fecha: true } } },
      orderBy: { id: "asc" },
    }),
    listarDespensa(),
  ]);
  return {
    rango,
    desde,
    hasta,
    items: items.map((i) => ({
      id: i.id,
      fecha: deFechaDb(i.menu.fecha),
      nombre: i.nombre,
      nombreNormalizado: i.nombreNormalizado,
      cantidad: i.cantidad,
      categoria: esUno(CATEGORIAS, i.categoria) ? i.categoria : "OTROS",
      estado: esUno(ESTADOS, i.estado) ? i.estado : "SIN_REVISAR",
    })),
    despensa,
  };
}

export async function cambiarEstadoItems(ids: number[], estado: Estado) {
  const r = await prisma.itemCompra.updateMany({
    where: { id: { in: ids } },
    data: { estado, actualizadoEn: new Date() },
  });
  return r.count;
}

// ---------------------------------------------------------------- despensa

export async function listarDespensa(): Promise<ProductoDespensa[]> {
  await connection();
  const filas = await prisma.despensa.findMany({ orderBy: { nombre: "asc" } });
  return filas.map((d) => ({
    id: d.id,
    nombre: d.nombre,
    categoria: esUno(CATEGORIAS, d.categoria) ? d.categoria : "DESPENSA",
    activo: d.activo,
  }));
}

/** true si nunca se ha configurado la despensa (no hay ni una fila). */
export async function despensaSinConfigurar(): Promise<boolean> {
  await connection();
  return (await prisma.despensa.count()) === 0;
}

/** Añade productos o reactiva los que ya existían (mismo nombre normalizado). */
export async function anadirADespensa(productos: { nombre: string; categoria: Categoria }[]) {
  const limpios = new Map<string, { nombre: string; categoria: Categoria }>();
  for (const p of productos) {
    const nombre = p.nombre.trim().replace(/\s+/g, " ").slice(0, 80);
    if (nombre) limpios.set(normalizar(nombre), { nombre, categoria: p.categoria });
  }
  await prisma.$transaction(
    [...limpios.entries()].map(([nombreNormalizado, p]) =>
      prisma.despensa.upsert({
        where: { nombreNormalizado },
        create: { nombre: p.nombre, categoria: p.categoria },
        update: { activo: true },
      }),
    ),
  );
}

export async function cambiarActivoDespensa(id: number, activo: boolean) {
  await prisma.despensa.update({ where: { id }, data: { activo } });
}
