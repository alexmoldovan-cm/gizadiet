import { TIPOS_RECETA, VALORACIONES, esUno, type FiltrosHistorial } from "./tipos";

/** Filtros del historial <-> parámetros de URL (?q=&tipo=&proteina=&fav=1&val=). */
export function leerFiltrosHistorial(params: URLSearchParams): FiltrosHistorial {
  const tipo = params.get("tipo");
  const val = params.get("val");
  return {
    q: params.get("q")?.trim().slice(0, 80) || undefined,
    tipo: esUno(TIPOS_RECETA, tipo) ? tipo : undefined,
    proteina: params.get("proteina")?.trim().slice(0, 60) || undefined,
    favoritas: params.get("fav") === "1" || undefined,
    valoracion: esUno(VALORACIONES, val) ? val : undefined,
  };
}

export function filtrosAParams(f: FiltrosHistorial): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.tipo) p.set("tipo", f.tipo);
  if (f.proteina) p.set("proteina", f.proteina);
  if (f.favoritas) p.set("fav", "1");
  if (f.valoracion) p.set("val", f.valoracion);
  return p;
}
