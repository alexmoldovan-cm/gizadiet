// Tipos de dominio compartidos entre servidor y navegador.

export const TIPOS_RECETA = ["COMIDA_TERMO", "CENA"] as const;
export type TipoReceta = (typeof TIPOS_RECETA)[number];

export const VALORACIONES = ["LE_GUSTO", "NO_LE_GUSTO"] as const;
export type Valoracion = (typeof VALORACIONES)[number];

/** Orden = recorrido por el súper. */
export const CATEGORIAS = [
  "FRUTA_VERDURA",
  "CARNE_PESCADO",
  "LACTEOS_HUEVOS",
  "DESPENSA",
  "OTROS",
] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export const ETIQUETA_CATEGORIA: Record<Categoria, string> = {
  FRUTA_VERDURA: "Fruta y verdura",
  CARNE_PESCADO: "Carne y pescado",
  LACTEOS_HUEVOS: "Lácteos y huevos",
  DESPENSA: "Despensa",
  OTROS: "Otros",
};

export const ESTADOS = ["SIN_REVISAR", "EN_CASA", "COMPRAR", "COMPRADO"] as const;
export type Estado = (typeof ESTADOS)[number];

export const ETIQUETA_TIPO: Record<TipoReceta, string> = {
  COMIDA_TERMO: "Comida · termo",
  CENA: "Cena ligera",
};

export type Ingrediente = {
  nombre: string;
  cantidadPeque: string;
  cantidadFamilia: string;
  categoria: Categoria;
};

export type Paso = {
  texto: string;
  minutos: number | null;
};

/** Programas del robot Beprochef Delicook. */
export const PROGRAMAS_ROBOT = [
  "Guisos",
  "Sopas",
  "Arroz",
  "Pasta",
  "Vapor",
  "Recalentar",
  "Mijoter",
  "Horno",
  "Fritos",
  "Plancha",
  "Postres",
  "Yogur",
  "Esterilizar",
  "Fuego lento",
] as const;

export type PasoRobot = {
  texto: string;
  /** Nombre del programa (normalmente uno de PROGRAMAS_ROBOT) o null si el paso es fuera del robot. */
  programa: string | null;
  minutos: number | null;
  temperatura: string | null;
};

export type ModoCocina = "mano" | "robot";
export type PreferenciaCocina = "preguntar" | ModoCocina;

export type Receta = {
  id: number;
  tipo: TipoReceta;
  nombre: string;
  tiempoMin: number;
  proteinaPrincipal: string;
  verduras: string[];
  ingredientes: Ingrediente[];
  pasos: Paso[];
  /** null = la receta es mejor a mano. */
  pasosRobot: PasoRobot[] | null;
  robotNota: string | null;
  consejoTermo: string | null;
  seguridad: string | null;
  porQueEsCompleta: string | null;
  valoracion: Valoracion | null;
  favorita: boolean;
  nota: string | null;
};

export type Menu = {
  id: number;
  fecha: string; // 'YYYY-MM-DD'
  diaSemana: string;
  prepararNocheAnterior: string | null;
  recetas: Receta[]; // COMIDA_TERMO primero, luego CENA
};

export type ItemCompra = {
  id: number;
  fecha: string;
  nombre: string;
  nombreNormalizado: string;
  cantidad: string | null;
  categoria: Categoria;
  estado: Estado;
};

export type ProductoDespensa = {
  id: number;
  nombre: string;
  categoria: Categoria;
  activo: boolean;
};

export type RangoCompra = "manana" | "semana";

export type DatosInicio = {
  hoy: string;
  manana: string;
  hora: number;
  menuHoy: Menu | null;
  menuManana: Menu | null;
  ultimaFecha: string | null;
};

export type DatosCompra = {
  rango: RangoCompra;
  desde: string;
  hasta: string;
  items: ItemCompra[];
  despensa: ProductoDespensa[];
};

export type ResumenReceta = {
  id: number;
  tipo: TipoReceta;
  nombre: string;
  proteinaPrincipal: string;
  valoracion: Valoracion | null;
  favorita: boolean;
};

export type ResumenMenu = {
  fecha: string;
  diaSemana: string;
  recetas: ResumenReceta[];
};

export type FiltrosHistorial = {
  q?: string;
  tipo?: TipoReceta;
  proteina?: string;
  favoritas?: boolean;
  valoracion?: Valoracion;
};

export type DatosHistorial = {
  menus: ResumenMenu[];
  proteinas: string[];
};

// ---------------------------------------------------------------- utilidades

export function esUno<T extends string>(lista: readonly T[], valor: unknown): valor is T {
  return typeof valor === "string" && (lista as readonly string[]).includes(valor);
}

function texto(v: unknown, porDefecto = ""): string {
  return typeof v === "string" ? v : typeof v === "number" ? String(v) : porDefecto;
}

/** Lee el jsonb de ingredientes de forma tolerante (lo escribe una IA a mano). */
export function leerIngredientes(json: unknown): Ingrediente[] {
  if (!Array.isArray(json)) return [];
  return json
    .filter((x): x is Record<string, unknown> => typeof x === "object" && x !== null)
    .map((x) => {
      const peque = texto(x.cantidad_peque);
      const familia = texto(x.cantidad_familia);
      return {
        nombre: texto(x.nombre),
        cantidadPeque: peque || familia,
        cantidadFamilia: familia || peque,
        categoria: esUno(CATEGORIAS, x.categoria) ? x.categoria : "OTROS",
      };
    })
    .filter((i) => i.nombre);
}

function minutos(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number.parseFloat(v) : NaN;
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

export function leerPasos(json: unknown): Paso[] {
  if (!Array.isArray(json)) return [];
  return json
    .map((x): Paso | null => {
      if (typeof x === "string") return { texto: x, minutos: null };
      if (typeof x !== "object" || x === null) return null;
      const r = x as Record<string, unknown>;
      return { texto: texto(r.texto), minutos: minutos(r.minutos) };
    })
    .filter((p): p is Paso => p !== null && p.texto !== "");
}

const sinTildes = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** "guisos", "GUISO", "Fuego Lento" → nombre canónico; desconocido → se deja tal cual. */
export function programaCanonico(v: unknown): string | null {
  if (typeof v !== "string" || !v.trim()) return null;
  const n = sinTildes(v);
  const encontrado = PROGRAMAS_ROBOT.find((p) => {
    const c = sinTildes(p);
    return c === n || `${n}s` === c || `${c}s` === n;
  });
  return encontrado ?? v.trim();
}

/** null si no hay versión robot (o viene vacía/mal formada). */
export function leerPasosRobot(json: unknown): PasoRobot[] | null {
  if (!Array.isArray(json)) return null;
  const pasos = json
    .map((x): PasoRobot | null => {
      if (typeof x === "string") return { texto: x, programa: null, minutos: null, temperatura: null };
      if (typeof x !== "object" || x === null) return null;
      const r = x as Record<string, unknown>;
      const temperatura = texto(r.temperatura).trim();
      return {
        texto: texto(r.texto),
        programa: programaCanonico(r.programa),
        minutos: minutos(r.minutos),
        temperatura: temperatura || null,
      };
    })
    .filter((p): p is PasoRobot => p !== null && p.texto !== "");
  return pasos.length > 0 ? pasos : null;
}
