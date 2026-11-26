// Normalización de nombres y emparejamiento con la despensa.
//
// normalizar() imita a la función SQL normalizar_texto() (minúsculas, sin
// tildes, espacios simples) para que los valores calculados en el navegador y
// los que guarda la base de datos coincidan.

export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function palabras(textoNormalizado: string): string[] {
  return textoNormalizado.split(/[^a-z0-9]+/).filter(Boolean);
}

/** Igualdad de palabras tolerante a singular/plural: huevo ↔ huevos, limón ↔ limones. */
function mismaPalabra(a: string, b: string): boolean {
  if (a === b) return true;
  const [corta, larga] = a.length <= b.length ? [a, b] : [b, a];
  return larga === `${corta}s` || larga === `${corta}es`;
}

/** ¿Aparece la secuencia `aguja` de palabras seguida dentro de `pajar`? */
function contieneSecuencia(pajar: string[], aguja: string[]): boolean {
  if (aguja.length === 0 || aguja.length > pajar.length) return false;
  for (let i = 0; i + aguja.length <= pajar.length; i++) {
    if (aguja.every((p, j) => mismaPalabra(pajar[i + j], p))) return true;
  }
  return false;
}

/**
 * ¿Corresponde el producto de la lista a este producto de la despensa?
 * El nombre de la despensa debe aparecer, con palabras completas y seguidas,
 * dentro del nombre del producto:
 *   "aceite de oliva virgen extra" ↔ "aceite de oliva"  ✔
 *   "huevo" ↔ "huevos"                                  ✔
 *   "salmón" ↔ "sal"                                    ✘
 *   "tomate maduro" ↔ "tomate triturado"                ✘
 *   "pan" ↔ "pan rallado"                               ✘
 */
export function coincideConDespensa(producto: string, despensa: string): boolean {
  return contieneSecuencia(palabras(normalizar(producto)), palabras(normalizar(despensa)));
}

/** Devuelve el producto de la despensa que mejor encaja (el de más palabras), o null. */
export function buscarEnDespensa<T extends { nombre: string }>(
  producto: string,
  despensa: readonly T[],
): T | null {
  let mejor: T | null = null;
  let mejorLongitud = 0;
  for (const item of despensa) {
    if (!coincideConDespensa(producto, item.nombre)) continue;
    const longitud = palabras(normalizar(item.nombre)).length;
    if (longitud > mejorLongitud) {
      mejor = item;
      mejorLongitud = longitud;
    }
  }
  return mejor;
}
