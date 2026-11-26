// Seed: 3 días de menús de ejemplo (ayer, hoy y mañana en hora de Madrid).
// Es seguro ejecutarlo varias veces: si ya hay menú en una fecha, la salta.
// No toca la despensa, para que al abrir la app aparezca el primer uso.
//
//   npm run db:seed

import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { aFechaDb, hoyMadrid, sumarDias } from "../src/lib/fechas";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL }),
});

type Cat = "FRUTA_VERDURA" | "CARNE_PESCADO" | "LACTEOS_HUEVOS" | "DESPENSA" | "OTROS";
type Ing = { nombre: string; cantidad_peque: string; cantidad_familia: string; categoria: Cat };
type Paso = { texto: string; minutos: number | null };
type PasoRobot = { texto: string; programa: string | null; minutos: number | null; temperatura: string | null };

type RecetaSeed = {
  tipo: "COMIDA_TERMO" | "CENA";
  nombre: string;
  tiempoMin: number;
  proteinaPrincipal: string;
  verduras: string[];
  ingredientes: Ing[];
  pasos: Paso[];
  /** Versión Delicook; se omite si la receta es mejor a mano. */
  pasosRobot?: PasoRobot[];
  robotNota?: string;
  consejoTermo?: string;
  seguridad: string;
  porQueEsCompleta: string;
  valoracion?: "LE_GUSTO" | "NO_LE_GUSTO";
  favorita?: boolean;
  nota?: string;
};

type MenuSeed = {
  prepararNocheAnterior: string | null;
  recetas: [RecetaSeed, RecetaSeed];
  compra: { nombre: string; cantidad: string; categoria: Cat }[];
};

const r = (texto: string, programa: string | null, minutos: number | null = null, temperatura: string | null = null): PasoRobot => ({
  texto,
  programa,
  minutos,
  temperatura,
});

const RECALENTAR_TERMO =
  "Usa Recalentar justo antes de llenar el termo: el mantener caliente del robot (~60 °C) no basta para el termo.";

const i = (nombre: string, peque: string, familia: string, categoria: Cat): Ing => ({
  nombre,
  cantidad_peque: peque,
  cantidad_familia: familia,
  categoria,
});

// ---------------------------------------------------------------- AYER
const ayer: MenuSeed = {
  prepararNocheAnterior: "Saca los muslos de pollo del congelador y déjalos en la nevera.",
  recetas: [
    {
      tipo: "COMIDA_TERMO",
      nombre: "Arroz meloso con pollo y verduritas",
      tiempoMin: 40,
      proteinaPrincipal: "pollo",
      verduras: ["pimiento rojo", "judías verdes", "cebolla"],
      ingredientes: [
        i("contramuslos de pollo deshuesados", "1 contramuslo pequeño", "4 contramuslos", "CARNE_PESCADO"),
        i("arroz redondo", "2 cucharadas", "1 vaso", "DESPENSA"),
        i("pimiento rojo", "un trocito", "medio pimiento", "FRUTA_VERDURA"),
        i("judías verdes", "un puñadito", "2 puñados", "FRUTA_VERDURA"),
        i("cebolla", "un trocito", "media cebolla", "FRUTA_VERDURA"),
        i("tomate triturado", "1 cucharada", "medio vaso", "DESPENSA"),
        i("caldo de pollo", "1 vaso", "3 vasos", "DESPENSA"),
        i("aceite de oliva virgen extra", "un chorrito", "2 cucharadas", "DESPENSA"),
      ],
      pasos: [
        { texto: "Corta el pollo en trozos pequeños y dóralo en la cazuela con el aceite.", minutos: 5 },
        { texto: "Añade la cebolla, el pimiento y las judías picados muy finos y sofríe a fuego suave.", minutos: 8 },
        { texto: "Incorpora el tomate triturado y deja que se reduzca un poco.", minutos: 3 },
        { texto: "Echa el arroz, remueve y añade el caldo caliente. Cuece removiendo de vez en cuando hasta que quede meloso.", minutos: 18 },
        { texto: "Apaga el fuego y deja reposar tapado.", minutos: 3 },
      ],
      pasosRobot: [
        r("Corta el pollo en trozos pequeños y pica muy finas la cebolla, el pimiento y las judías.", null),
        r("Dora el pollo con el aceite, con la tapa abierta.", "Fritos", 5),
        r("Añade las verduras y el tomate y sofríe removiendo de vez en cuando.", "Fritos", 8),
        r("Echa el arroz y el caldo caliente, remueve una vez y cierra la tapa.", "Arroz", 18),
        r("Deja reposar con la tapa cerrada antes de servir.", null, 3),
      ],
      robotNota: RECALENTAR_TERMO,
      consejoTermo:
        "Deja el arroz un poco más caldoso de lo normal: en el termo sigue absorbiendo líquido. Precalienta el termo con agua hirviendo.",
      seguridad: "El pollo en trocitos muy pequeños o desmenuzado. Las judías verdes bien cocidas y cortadas finas.",
      porQueEsCompleta: "Arroz como hidrato, pollo como proteína y tres verduras distintas, con aceite de oliva.",
      valoracion: "LE_GUSTO",
      favorita: true,
      nota: "Se lo comió todo. Repetir.",
    },
    {
      tipo: "CENA",
      nombre: "Crema de calabacín con queso fresco",
      tiempoMin: 25,
      proteinaPrincipal: "queso fresco",
      verduras: ["calabacín", "puerro"],
      ingredientes: [
        i("calabacín", "medio calabacín pequeño", "2 calabacines", "FRUTA_VERDURA"),
        i("puerro", "un trocito", "1 puerro", "FRUTA_VERDURA"),
        i("patata", "media patata pequeña", "1 patata grande", "FRUTA_VERDURA"),
        i("queso fresco batido", "1 cucharada", "3 cucharadas", "LACTEOS_HUEVOS"),
        i("aceite de oliva virgen extra", "un chorrito", "1 cucharada", "DESPENSA"),
        i("pan", "una rebanada pequeña", "media barra", "OTROS"),
      ],
      pasos: [
        { texto: "Pocha el puerro picado con el aceite a fuego suave.", minutos: 5 },
        { texto: "Añade el calabacín y la patata en trozos, cubre con agua y cuece.", minutos: 15 },
        { texto: "Tritura con el queso fresco hasta que quede una crema fina.", minutos: null },
      ],
      pasosRobot: [
        r("Trocea el puerro, el calabacín y la patata.", null),
        r("Ponlo todo en la cubeta con el aceite y agua hasta cubrir, y cierra la tapa.", "Sopas", 20),
        r("Tritura fuera del robot con el queso fresco hasta que quede una crema fina.", null),
      ],
      robotNota:
        "Puedes dejarlo programado la noche anterior con inicio diferido: las verduras crudas aguantan bien a temperatura ambiente. El queso, añádelo al triturar.",
      seguridad: "Sirve la crema templada, sin grumos. El pan en tiras para que lo coja con la mano.",
      porQueEsCompleta: "Verdura y patata para la energía, y el queso aporta proteína y calcio.",
      valoracion: "NO_LE_GUSTO",
      nota: "No le hizo gracia la textura; probar con menos patata.",
    },
  ],
  compra: [
    { nombre: "contramuslos de pollo deshuesados", cantidad: "4 contramuslos", categoria: "CARNE_PESCADO" },
    { nombre: "arroz redondo", cantidad: "1 vaso", categoria: "DESPENSA" },
    { nombre: "pimiento rojo", cantidad: "medio pimiento", categoria: "FRUTA_VERDURA" },
    { nombre: "judías verdes", cantidad: "2 puñados", categoria: "FRUTA_VERDURA" },
    { nombre: "cebolla", cantidad: "media cebolla", categoria: "FRUTA_VERDURA" },
    { nombre: "tomate triturado", cantidad: "medio vaso", categoria: "DESPENSA" },
    { nombre: "caldo de pollo", cantidad: "3 vasos", categoria: "DESPENSA" },
    { nombre: "calabacín", cantidad: "2 calabacines", categoria: "FRUTA_VERDURA" },
    { nombre: "puerro", cantidad: "1 puerro", categoria: "FRUTA_VERDURA" },
    { nombre: "patata", cantidad: "1 patata grande", categoria: "FRUTA_VERDURA" },
    { nombre: "queso fresco batido", cantidad: "3 cucharadas", categoria: "LACTEOS_HUEVOS" },
    { nombre: "aceite de oliva virgen extra", cantidad: "3 cucharadas", categoria: "DESPENSA" },
    { nombre: "pan", cantidad: "media barra", categoria: "OTROS" },
  ],
};

// ---------------------------------------------------------------- HOY
const hoy: MenuSeed = {
  prepararNocheAnterior: "Pon las lentejas en remojo si no son de bote.",
  recetas: [
    {
      tipo: "COMIDA_TERMO",
      nombre: "Lentejas estofadas con zanahoria y calabaza",
      tiempoMin: 35,
      proteinaPrincipal: "lentejas",
      verduras: ["zanahoria", "calabaza", "cebolla"],
      ingredientes: [
        i("lentejas cocidas de bote", "3 cucharadas", "1 bote grande", "DESPENSA"),
        i("zanahoria", "media zanahoria", "2 zanahorias", "FRUTA_VERDURA"),
        i("calabaza", "un puñadito en dados", "un trozo como un puño", "FRUTA_VERDURA"),
        i("cebolla", "un trocito", "media cebolla", "FRUTA_VERDURA"),
        i("ajo", "media lámina", "1 diente", "FRUTA_VERDURA"),
        i("pimentón dulce", "una pizca", "media cucharadita", "DESPENSA"),
        i("aceite de oliva virgen extra", "un chorrito", "2 cucharadas", "DESPENSA"),
        i("arroz", "1 cucharada", "medio vaso", "DESPENSA"),
      ],
      pasos: [
        { texto: "Pica la cebolla, el ajo y la zanahoria muy finos y sofríe en el aceite a fuego suave.", minutos: 8 },
        { texto: "Añade la calabaza en dados y el pimentón, remueve y cubre con agua.", minutos: null },
        { texto: "Echa el arroz y cuece hasta que esté tierno.", minutos: 15 },
        { texto: "Incorpora las lentejas lavadas y escurridas y cuece a fuego suave.", minutos: 5 },
        { texto: "Aplasta un poco la ración de la peque con un tenedor.", minutos: null },
      ],
      pasosRobot: [
        r("Pica la cebolla, el ajo y la zanahoria muy finos y corta la calabaza en dados.", null),
        r("Sofríe la cebolla, el ajo y la zanahoria con el aceite, con la tapa abierta.", "Fritos", 8),
        r("Añade la calabaza, el pimentón, el arroz y agua hasta cubrir, y cierra la tapa.", "Guisos", 15),
        r("Incorpora las lentejas lavadas y escurridas.", "Fuego lento", 5),
        r("Aplasta un poco la ración de la peque con un tenedor.", null),
      ],
      robotNota: RECALENTAR_TERMO,
      consejoTermo:
        "Llena el termo con el guiso muy caliente y con caldo: las lentejas espesan al enfriarse. Precalienta el termo 5 minutos.",
      seguridad: "Aplasta ligeramente las lentejas y deja la verdura muy blanda, en trocitos pequeños.",
      porQueEsCompleta:
        "Legumbre con arroz da una proteína completa; verduras variadas y aceite de oliva. El hierro se absorbe mejor con fruta rica en vitamina C de postre.",
    },
    {
      tipo: "CENA",
      nombre: "Merluza al horno con puré de patata y brócoli",
      tiempoMin: 30,
      proteinaPrincipal: "merluza",
      verduras: ["brócoli"],
      ingredientes: [
        i("merluza (lomos sin espinas)", "1 trozo del tamaño de su palma", "3 lomos", "CARNE_PESCADO"),
        i("patata", "1 patata pequeña", "3 patatas medianas", "FRUTA_VERDURA"),
        i("brócoli", "2 arbolitos", "1 brócoli pequeño", "FRUTA_VERDURA"),
        i("leche", "un chorrito", "medio vaso", "LACTEOS_HUEVOS"),
        i("aceite de oliva virgen extra", "un chorrito", "2 cucharadas", "DESPENSA"),
        i("limón", "unas gotas", "medio limón", "FRUTA_VERDURA"),
      ],
      pasos: [
        { texto: "Precalienta el horno a 180 °C. Pela y trocea las patatas y cuécelas en agua.", minutos: 20 },
        { texto: "Coloca la merluza en una bandeja con un chorrito de aceite y unas gotas de limón y hornea.", minutos: 12 },
        { texto: "Cuece el brócoli al vapor hasta que esté muy tierno.", minutos: 8 },
        { texto: "Machaca las patatas con la leche y un poco de aceite hasta hacer un puré.", minutos: null },
      ],
      pasosRobot: [
        r("Pela y trocea las patatas y ponlas en la cubeta con agua sin llegar a la cesta de vapor.", null),
        r("Cuece las patatas.", "Vapor", 12),
        r("Coloca la merluza con unas gotas de limón y el brócoli en la cesta de vapor y sigue cocinando.", "Vapor", 10),
        r("Machaca las patatas con la leche y un poco de aceite hasta hacer un puré.", null),
      ],
      robotNota: "La merluza en la cesta queda muy jugosa. No la dejes en mantener caliente mucho rato: se reseca.",
      seguridad: "Desmenuza la merluza con los dedos para comprobar que no quedan espinas. El brócoli, muy tierno y en trozos pequeños.",
      porQueEsCompleta: "Pescado blanco como proteína ligera, patata como hidrato y brócoli como verdura.",
    },
  ],
  compra: [
    { nombre: "lentejas cocidas de bote", cantidad: "1 bote grande", categoria: "DESPENSA" },
    { nombre: "zanahoria", cantidad: "2 zanahorias", categoria: "FRUTA_VERDURA" },
    { nombre: "calabaza", cantidad: "un trozo como un puño", categoria: "FRUTA_VERDURA" },
    { nombre: "cebolla", cantidad: "media cebolla", categoria: "FRUTA_VERDURA" },
    { nombre: "ajo", cantidad: "1 diente", categoria: "FRUTA_VERDURA" },
    { nombre: "pimentón dulce", cantidad: "media cucharadita", categoria: "DESPENSA" },
    { nombre: "arroz", cantidad: "medio vaso", categoria: "DESPENSA" },
    { nombre: "merluza (lomos sin espinas)", cantidad: "3 lomos", categoria: "CARNE_PESCADO" },
    { nombre: "patata", cantidad: "3 patatas medianas", categoria: "FRUTA_VERDURA" },
    { nombre: "brócoli", cantidad: "1 brócoli pequeño", categoria: "FRUTA_VERDURA" },
    { nombre: "leche", cantidad: "medio vaso", categoria: "LACTEOS_HUEVOS" },
    { nombre: "limón", cantidad: "medio limón", categoria: "FRUTA_VERDURA" },
    { nombre: "aceite de oliva virgen extra", cantidad: "4 cucharadas", categoria: "DESPENSA" },
  ],
};

// ---------------------------------------------------------------- MAÑANA
const manana: MenuSeed = {
  prepararNocheAnterior:
    "Saca la carne picada del congelador y pásala a la nevera. Deja cocida la pasta si quieres ganar tiempo por la mañana.",
  recetas: [
    {
      tipo: "COMIDA_TERMO",
      nombre: "Macarrones con boloñesa de ternera y verduras escondidas",
      tiempoMin: 35,
      proteinaPrincipal: "ternera",
      verduras: ["zanahoria", "calabacín", "cebolla"],
      ingredientes: [
        i("carne picada de ternera", "2 cucharadas colmadas", "una bandeja pequeña", "CARNE_PESCADO"),
        i("macarrones", "un puñado pequeño", "3 puñados grandes", "DESPENSA"),
        i("tomate triturado", "2 cucharadas", "1 vaso", "DESPENSA"),
        i("zanahoria", "media zanahoria", "1 zanahoria", "FRUTA_VERDURA"),
        i("calabacín", "un trozo como un dedo", "medio calabacín", "FRUTA_VERDURA"),
        i("cebolla", "un trocito", "media cebolla", "FRUTA_VERDURA"),
        i("orégano", "una pizca", "media cucharadita", "DESPENSA"),
        i("aceite de oliva virgen extra", "un chorrito", "2 cucharadas", "DESPENSA"),
      ],
      pasos: [
        { texto: "Ralla la zanahoria y el calabacín y pica la cebolla muy fina. Sofríe todo en el aceite.", minutos: 8 },
        { texto: "Añade la carne picada y cocina deshaciéndola con la cuchara hasta que cambie de color.", minutos: 6 },
        { texto: "Incorpora el tomate y el orégano y deja que se haga a fuego suave.", minutos: 15 },
        { texto: "Mientras, cuece los macarrones en agua sin sal, un par de minutos más de lo que indica el paquete.", minutos: 12 },
        { texto: "Mezcla la pasta escurrida con la salsa.", minutos: null },
      ],
      pasosRobot: [
        r("Ralla la zanahoria y el calabacín y pica la cebolla muy fina.", null),
        r("Sofríe las verduras con el aceite, con la tapa abierta.", "Fritos", 8),
        r("Añade la carne picada y cocina deshaciéndola con la cuchara.", "Fritos", 6),
        r("Incorpora el tomate y el orégano, cierra la tapa y deja que se haga la salsa.", "Mijoter", 15),
        r("Saca la salsa a un bol y lava la cubeta.", null),
        r("Cuece los macarrones con agua hasta cubrirlos bien.", "Pasta", 12),
        r("Escurre y mezcla con la salsa.", null),
      ],
      robotNota: RECALENTAR_TERMO,
      consejoTermo:
        "Mezcla la pasta con bastante salsa y añade un par de cucharadas del agua de cocción para que no se apelmace en el termo.",
      seguridad: "Corta los macarrones por la mitad. La carne bien deshecha, sin trozos grandes.",
      porQueEsCompleta: "Pasta como hidrato, ternera como proteína y hierro, y tres verduras ralladas dentro de la salsa.",
    },
    {
      tipo: "CENA",
      nombre: "Revuelto de huevo con espinacas y tostada",
      tiempoMin: 15,
      proteinaPrincipal: "huevo",
      verduras: ["espinacas", "tomate"],
      ingredientes: [
        i("huevos", "1 huevo", "5 huevos", "LACTEOS_HUEVOS"),
        i("espinacas frescas", "un puñadito", "2 puñados grandes", "FRUTA_VERDURA"),
        i("tomate maduro", "medio tomate pequeño", "2 tomates", "FRUTA_VERDURA"),
        i("pan", "una rebanada pequeña", "media barra", "OTROS"),
        i("aceite de oliva virgen extra", "unas gotas", "1 cucharada", "DESPENSA"),
      ],
      pasos: [
        { texto: "Saltea las espinacas picadas con unas gotas de aceite hasta que se reduzcan.", minutos: 3 },
        { texto: "Añade los huevos batidos y remueve a fuego suave hasta que el revuelto esté bien cuajado.", minutos: 3 },
        { texto: "Tuesta el pan y ralla el tomate por encima.", minutos: null },
      ],
      seguridad: "El huevo siempre bien cuajado. La tostada en tiras; el tomate rallado, sin piel.",
      porQueEsCompleta: "Huevo como proteína completa, espinacas y tomate como verdura y el pan como hidrato.",
    },
  ],
  compra: [
    { nombre: "carne picada de ternera", cantidad: "una bandeja pequeña", categoria: "CARNE_PESCADO" },
    { nombre: "macarrones", cantidad: "3 puñados grandes", categoria: "DESPENSA" },
    { nombre: "tomate triturado", cantidad: "1 vaso", categoria: "DESPENSA" },
    { nombre: "zanahoria", cantidad: "1 zanahoria", categoria: "FRUTA_VERDURA" },
    { nombre: "calabacín", cantidad: "medio calabacín", categoria: "FRUTA_VERDURA" },
    { nombre: "cebolla", cantidad: "media cebolla", categoria: "FRUTA_VERDURA" },
    { nombre: "orégano", cantidad: "media cucharadita", categoria: "DESPENSA" },
    { nombre: "huevos", cantidad: "5 huevos", categoria: "LACTEOS_HUEVOS" },
    { nombre: "espinacas frescas", cantidad: "2 puñados grandes", categoria: "FRUTA_VERDURA" },
    { nombre: "tomate maduro", cantidad: "2 tomates", categoria: "FRUTA_VERDURA" },
    { nombre: "pan", cantidad: "media barra", categoria: "OTROS" },
    { nombre: "aceite de oliva virgen extra", cantidad: "3 cucharadas", categoria: "DESPENSA" },
  ],
};

async function sembrar(fecha: string, menu: MenuSeed) {
  const existe = await prisma.menu.findUnique({ where: { fecha: aFechaDb(fecha) } });
  if (existe) {
    console.log(`· ${fecha}: ya existe, lo salto`);
    return;
  }
  await prisma.menu.create({
    data: {
      fecha: aFechaDb(fecha),
      prepararNocheAnterior: menu.prepararNocheAnterior,
      recetas: {
        create: menu.recetas.map((r) => ({
          ...r,
          valoradaEn: r.valoracion || r.favorita || r.nota ? new Date() : null,
        })),
      },
      itemsCompra: { create: menu.compra },
    },
  });
  console.log(`✓ ${fecha}: menú creado`);
}

async function main() {
  const fechaHoy = hoyMadrid();
  await sembrar(sumarDias(fechaHoy, -1), ayer);
  await sembrar(fechaHoy, hoy);
  await sembrar(sumarDias(fechaHoy, 1), manana);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
