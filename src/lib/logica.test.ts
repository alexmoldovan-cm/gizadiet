import { test } from "node:test";
import assert from "node:assert/strict";

import { construirLista, estadoCombinado } from "./compra";
import {
  diaIso,
  domingoDeSemana,
  hoyMadrid,
  horaMadrid,
  lunesDeSemana,
  sumarDias,
  tituloSemana,
} from "./fechas";
import { formatear, reducir, restante, type Temporizador } from "./temporizadores";
import { buscarEnDespensa, coincideConDespensa, normalizar } from "./normalizar";
import type { ItemCompra, ProductoDespensa } from "./tipos";
import { leerIngredientes, leerPasos, leerPasosRobot, programaCanonico } from "./tipos";

test("normalizar quita tildes, mayúsculas y espacios", () => {
  assert.equal(normalizar("  Crema de  Calabacín "), "crema de calabacin");
  assert.equal(normalizar("Piñones"), "pinones");
});

test("coincidencias con la despensa", () => {
  assert.ok(coincideConDespensa("aceite de oliva virgen extra", "aceite de oliva"));
  assert.ok(coincideConDespensa("Huevo", "huevos"));
  assert.ok(coincideConDespensa("caldo de verduras", "caldo"));
  assert.ok(coincideConDespensa("limones", "limón"));
  assert.ok(!coincideConDespensa("salmón", "sal"));
  assert.ok(!coincideConDespensa("tomate maduro", "tomate triturado"));
  assert.ok(!coincideConDespensa("pan", "pan rallado"));
  assert.ok(!coincideConDespensa("aceite", "aceite de oliva"));
});

test("buscarEnDespensa elige la coincidencia más específica", () => {
  const despensa = [{ nombre: "aceite" }, { nombre: "aceite de oliva" }];
  assert.equal(buscarEnDespensa("aceite de oliva virgen extra", despensa)?.nombre, "aceite de oliva");
  assert.equal(buscarEnDespensa("merluza", despensa), null);
});

test("fechas en hora de Madrid, no en UTC", () => {
  // 23:30 UTC del 26 de noviembre = 00:30 del 27 en Madrid (invierno, UTC+1).
  const noche = new Date("2026-11-26T23:30:00Z");
  assert.equal(hoyMadrid(noche), "2026-11-27");
  assert.equal(horaMadrid(noche), 0);
  // Verano (UTC+2): 22:30 UTC del 30 de junio = 00:30 del 1 de julio.
  assert.equal(hoyMadrid(new Date("2026-06-30T22:30:00Z")), "2026-07-01");
  // Cambio de hora de octubre: 18:00 UTC del 25-oct = 19:00 en Madrid.
  assert.equal(horaMadrid(new Date("2026-10-25T18:00:00Z")), 19);
});

test("aritmética de fechas", () => {
  assert.equal(sumarDias("2026-12-31", 1), "2027-01-01");
  assert.equal(sumarDias("2026-03-01", -1), "2026-02-28");
  assert.equal(diaIso("2026-11-26"), 4); // jueves
  assert.equal(diaIso("2026-11-29"), 7); // domingo
  assert.equal(lunesDeSemana("2026-11-29"), "2026-11-23");
  assert.equal(domingoDeSemana("2026-11-23"), "2026-11-29");
  assert.equal(tituloSemana("2026-11-23"), "Semana del 23 al 29 de noviembre");
  assert.equal(tituloSemana("2026-11-30"), "Semana del 30 de noviembre al 6 de diciembre");
});

test("estado combinado de un producto repetido", () => {
  assert.equal(estadoCombinado(["EN_CASA", "SIN_REVISAR"]), "SIN_REVISAR");
  assert.equal(estadoCombinado(["EN_CASA", "COMPRAR"]), "COMPRAR");
  assert.equal(estadoCombinado(["COMPRADO", "EN_CASA"]), "COMPRADO");
  assert.equal(estadoCombinado(["EN_CASA", "EN_CASA"]), "EN_CASA");
});

test("construirLista separa preguntas de despensa, resto y para comprar", () => {
  const item = (id: number, fecha: string, nombre: string, categoria: ItemCompra["categoria"], estado: ItemCompra["estado"] = "SIN_REVISAR"): ItemCompra => ({
    id,
    fecha,
    nombre,
    nombreNormalizado: normalizar(nombre),
    cantidad: "algo",
    categoria,
    estado,
  });
  const items = [
    item(1, "2026-11-27", "aceite de oliva virgen extra", "DESPENSA"),
    item(2, "2026-11-27", "merluza", "CARNE_PESCADO"),
    item(3, "2026-11-27", "zanahoria", "FRUTA_VERDURA", "COMPRAR"),
    item(4, "2026-11-28", "Zanahoria", "FRUTA_VERDURA", "COMPRADO"),
    item(5, "2026-11-28", "sal", "DESPENSA", "EN_CASA"),
  ];
  const despensa: ProductoDespensa[] = [
    { id: 1, nombre: "aceite de oliva", categoria: "DESPENSA", activo: true },
    { id: 2, nombre: "sal", categoria: "DESPENSA", activo: true },
    { id: 3, nombre: "merluza", categoria: "CARNE_PESCADO", activo: false },
  ];
  const lista = construirLista(items, despensa);

  assert.deepEqual(lista.preguntas.map((p) => p.nombre), ["aceite de oliva virgen extra"]);
  assert.equal(lista.preguntas[0].despensa, "aceite de oliva");

  const revisar = lista.revisar.flatMap((g) => g.productos.map((p) => p.nombre));
  assert.deepEqual(revisar, ["zanahoria", "merluza", "sal"]); // orden del súper

  const zanahoria = lista.revisar[0].productos[0];
  assert.deepEqual(zanahoria.ids, [3, 4]);
  assert.equal(zanahoria.estado, "COMPRAR");

  assert.deepEqual(lista.paraComprar.map((g) => g.categoria), ["FRUTA_VERDURA"]);
  assert.equal(lista.pendientes, 1);
});

test("lectura tolerante del JSON de recetas", () => {
  const ing = leerIngredientes([
    { nombre: "arroz", cantidad_peque: "2 cucharadas", cantidad_familia: "1 vaso", categoria: "DESPENSA" },
    { nombre: "pera", cantidad_familia: "3 peras", categoria: "RARA" },
    { cantidad_peque: "sin nombre" },
    "basura",
  ]);
  assert.equal(ing.length, 2);
  assert.equal(ing[1].cantidadPeque, "3 peras");
  assert.equal(ing[1].categoria, "OTROS");

  const pasos = leerPasos([
    { texto: "Cuece", minutos: 12 },
    { texto: "Sirve", minutos: null },
    { texto: "Reposa", minutos: "5" },
    "Paso suelto",
  ]);
  assert.deepEqual(pasos.map((p) => p.minutos), [12, null, 5, null]);
});

// ---------------------------------------------------------------- temporizadores

test("temporizador: iniciar, pausar, reanudar, ajustar y reiniciar a mano", () => {
  let l: Temporizador[] = [];
  l = reducir(l, { tipo: "crear", id: "a", etiqueta: "Paso 2", paso: 1, minutos: 10, ahora: 0 });
  assert.equal(l[0].estado, "listo");
  assert.equal(restante(l[0], 999_999), 600_000); // no corre solo

  l = reducir(l, { tipo: "iniciar", id: "a", ahora: 1_000 });
  assert.equal(restante(l[0], 61_000), 540_000);

  l = reducir(l, { tipo: "pausar", id: "a", ahora: 61_000 });
  assert.equal(l[0].estado, "pausado");
  assert.equal(restante(l[0], 500_000), 540_000); // pausado no avanza

  l = reducir(l, { tipo: "ajustar", id: "a", minutos: 1, ahora: 500_000 });
  assert.equal(restante(l[0], 500_000), 600_000);

  l = reducir(l, { tipo: "iniciar", id: "a", ahora: 600_000 }); // reanudar
  l = reducir(l, { tipo: "ajustar", id: "a", minutos: -1, ahora: 600_000 });
  assert.equal(restante(l[0], 600_000), 540_000);

  l = reducir(l, { tipo: "reiniciar", id: "a" });
  assert.equal(l[0].estado, "listo");
  assert.equal(l[0].restanteMs, l[0].duracionMs);
});

test("temporizador: varios a la vez y aviso al terminar", () => {
  let l: Temporizador[] = [];
  l = reducir(l, { tipo: "crear", id: "a", etiqueta: "Arroz", paso: 0, minutos: 1, ahora: 0, iniciar: true });
  l = reducir(l, { tipo: "crear", id: "b", etiqueta: "Libre", paso: null, minutos: 5, ahora: 0, iniciar: true });
  const antes = l;
  assert.equal(reducir(l, { tipo: "comprobar", ahora: 30_000 }), antes); // nada que cambiar
  l = reducir(l, { tipo: "comprobar", ahora: 60_000 });
  assert.equal(l[0].estado, "terminado");
  assert.equal(l[1].estado, "corriendo");
  l = reducir(l, { tipo: "quitar", id: "a" });
  assert.deepEqual(l.map((t) => t.id), ["b"]);
  assert.equal(formatear(65_000), "1:05");
  assert.equal(formatear(3_725_000), "1:02:05");
});

test("lectura tolerante de pasos_robot", () => {
  assert.equal(leerPasosRobot(null), null);
  assert.equal(leerPasosRobot([]), null);
  const pasos = leerPasosRobot([
    { texto: "Sofríe", programa: "fritos", minutos: 5, temperatura: null },
    { texto: "Guisa", programa: "GUISO", minutos: "25", temperatura: "" },
    { texto: "Hornea", programa: "Horno", minutos: 20, temperatura: "160 °C" },
    { texto: "Tritura", programa: null, minutos: null },
    { texto: "Raro", programa: "Turbo" },
  ]);
  assert.ok(pasos);
  assert.deepEqual(pasos.map((p) => p.programa), ["Fritos", "Guisos", "Horno", null, "Turbo"]);
  assert.deepEqual(pasos.map((p) => p.minutos), [5, 25, 20, null, null]);
  assert.equal(pasos[1].temperatura, null);
  assert.equal(pasos[2].temperatura, "160 °C");
  assert.equal(programaCanonico("fuego lento"), "Fuego lento");
});
