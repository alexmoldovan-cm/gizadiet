// Lógica pura de la lista de la compra (se usa en el navegador y en tests).

import { buscarEnDespensa } from "./normalizar";
import {
  CATEGORIAS,
  type Categoria,
  type Estado,
  type ItemCompra,
  type ProductoDespensa,
} from "./tipos";

/** Un producto de la lista; en "esta semana" puede agrupar filas de varios días. */
export type ProductoLista = {
  clave: string;
  ids: number[];
  nombre: string;
  cantidades: { fecha: string; cantidad: string | null }[];
  categoria: Categoria;
  estado: Estado;
  /** Producto de la despensa con el que coincide, si lo hay. */
  despensa: string | null;
};

export type GrupoCategoria = { categoria: Categoria; productos: ProductoLista[] };

export type ListaCompra = {
  /** "¿Sigues teniendo…?": de la despensa y aún sin revisar. */
  preguntas: ProductoLista[];
  /** El resto, por secciones del súper. */
  revisar: GrupoCategoria[];
  /** Solo COMPRAR y COMPRADO, por secciones (los comprados al final). */
  paraComprar: GrupoCategoria[];
  pendientes: number;
};

/**
 * Estado conjunto de un producto que aparece varios días:
 * si alguna fila está sin revisar, se vuelve a preguntar; si alguna hay que
 * comprarla, se compra; si todo se compró o se tenía, se refleja así.
 */
export function estadoCombinado(estados: Estado[]): Estado {
  if (estados.includes("SIN_REVISAR")) return "SIN_REVISAR";
  if (estados.includes("COMPRAR")) return "COMPRAR";
  if (estados.includes("COMPRADO")) return "COMPRADO";
  return "EN_CASA";
}

export function agruparProductos(
  items: readonly ItemCompra[],
  despensa: readonly ProductoDespensa[],
): ProductoLista[] {
  const activos = despensa.filter((d) => d.activo);
  const porClave = new Map<string, ItemCompra[]>();
  for (const item of items) {
    const clave = item.nombreNormalizado || item.nombre.toLowerCase();
    const lista = porClave.get(clave);
    if (lista) lista.push(item);
    else porClave.set(clave, [item]);
  }

  return [...porClave.entries()].map(([clave, filas]) => {
    const ordenadas = [...filas].sort((a, b) => a.fecha.localeCompare(b.fecha));
    const primera = ordenadas[0];
    return {
      clave,
      ids: ordenadas.map((f) => f.id),
      nombre: primera.nombre,
      cantidades: ordenadas.map((f) => ({ fecha: f.fecha, cantidad: f.cantidad })),
      categoria: primera.categoria,
      estado: estadoCombinado(ordenadas.map((f) => f.estado)),
      despensa: buscarEnDespensa(primera.nombre, activos)?.nombre ?? null,
    };
  });
}

function porCategoria(
  productos: ProductoLista[],
  orden: (a: ProductoLista, b: ProductoLista) => number,
): GrupoCategoria[] {
  return CATEGORIAS.map((categoria) => ({
    categoria,
    productos: productos.filter((p) => p.categoria === categoria).sort(orden),
  })).filter((g) => g.productos.length > 0);
}

const porNombre = (a: ProductoLista, b: ProductoLista) => a.nombre.localeCompare(b.nombre, "es");

export function construirLista(
  items: readonly ItemCompra[],
  despensa: readonly ProductoDespensa[],
): ListaCompra {
  const productos = agruparProductos(items, despensa);

  const preguntas = productos
    .filter((p) => p.despensa !== null && p.estado === "SIN_REVISAR")
    .sort(porNombre);
  const enPreguntas = new Set(preguntas.map((p) => p.clave));

  const revisar = porCategoria(
    productos.filter((p) => !enPreguntas.has(p.clave)),
    porNombre,
  );

  const paraComprar = porCategoria(
    productos.filter((p) => p.estado === "COMPRAR" || p.estado === "COMPRADO"),
    (a, b) => {
      if (a.estado !== b.estado) return a.estado === "COMPRAR" ? -1 : 1;
      return porNombre(a, b);
    },
  );

  return {
    preguntas,
    revisar,
    paraComprar,
    pendientes: productos.filter((p) => p.estado === "COMPRAR").length,
  };
}
