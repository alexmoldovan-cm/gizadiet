"use client";

import { useState } from "react";

import { normalizar } from "@/lib/normalizar";
import type { Categoria, ProductoDespensa } from "@/lib/tipos";

export const SUGERENCIAS: { nombre: string; categoria: Categoria }[] = [
  { nombre: "aceite de oliva", categoria: "DESPENSA" },
  { nombre: "sal", categoria: "DESPENSA" },
  { nombre: "ajo", categoria: "FRUTA_VERDURA" },
  { nombre: "cebolla", categoria: "FRUTA_VERDURA" },
  { nombre: "patatas", categoria: "FRUTA_VERDURA" },
  { nombre: "arroz", categoria: "DESPENSA" },
  { nombre: "pasta", categoria: "DESPENSA" },
  { nombre: "harina", categoria: "DESPENSA" },
  { nombre: "huevos", categoria: "LACTEOS_HUEVOS" },
  { nombre: "leche", categoria: "LACTEOS_HUEVOS" },
  { nombre: "tomate triturado", categoria: "DESPENSA" },
  { nombre: "pimentón", categoria: "DESPENSA" },
  { nombre: "orégano", categoria: "DESPENSA" },
  { nombre: "caldo", categoria: "DESPENSA" },
  { nombre: "pan rallado", categoria: "DESPENSA" },
  { nombre: "legumbres cocidas en bote", categoria: "DESPENSA" },
  { nombre: "zanahorias", categoria: "FRUTA_VERDURA" },
  { nombre: "limones", categoria: "FRUTA_VERDURA" },
  { nombre: "yogur natural", categoria: "LACTEOS_HUEVOS" },
  { nombre: "copos de avena", categoria: "DESPENSA" },
];

type Props = {
  /** Productos ya guardados (activos e inactivos). */
  guardados: ProductoDespensa[];
  /** Selección inicial cuando no hay nada guardado (primer uso). */
  modo: "primer-uso" | "ajustes";
  onGuardar: (productos: { nombre: string; categoria: Categoria }[], quitar: number[]) => Promise<void>;
  textoBoton: string;
};

/**
 * Chips para marcar con un toque + campo para productos propios.
 * El resultado se guarda de una vez al pulsar el botón.
 */
export function EditorDespensa({ guardados, modo, onGuardar, textoBoton }: Props) {
  const activosIniciales = guardados.filter((g) => g.activo).map((g) => g.nombre);
  const [seleccion, setSeleccion] = useState<Map<string, { nombre: string; categoria: Categoria }>>(() => {
    const m = new Map<string, { nombre: string; categoria: Categoria }>();
    for (const g of guardados.filter((x) => x.activo)) m.set(normalizar(g.nombre), g);
    return m;
  });
  const [propio, setPropio] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  // Opciones visibles: sugerencias + lo guardado + lo añadido a mano.
  const opciones = new Map<string, { nombre: string; categoria: Categoria }>();
  for (const s of SUGERENCIAS) opciones.set(normalizar(s.nombre), s);
  for (const g of guardados) opciones.set(normalizar(g.nombre), g);
  for (const [k, v] of seleccion) opciones.set(k, v);

  function alternar(p: { nombre: string; categoria: Categoria }) {
    const clave = normalizar(p.nombre);
    setSeleccion((prev) => {
      const sig = new Map(prev);
      if (sig.has(clave)) sig.delete(clave);
      else sig.set(clave, p);
      return sig;
    });
    setMensaje(null);
  }

  function anadirPropio() {
    const nombre = propio.trim().replace(/\s+/g, " ");
    if (!nombre) return;
    setSeleccion((prev) => new Map(prev).set(normalizar(nombre), { nombre, categoria: "DESPENSA" }));
    setPropio("");
    setMensaje(null);
  }

  async function guardar() {
    setGuardando(true);
    setMensaje(null);
    try {
      const claves = new Set(seleccion.keys());
      const quitar = guardados.filter((g) => g.activo && !claves.has(normalizar(g.nombre))).map((g) => g.id);
      await onGuardar([...seleccion.values()], quitar);
      setMensaje("Despensa guardada");
    } catch {
      setMensaje("No se ha podido guardar. Inténtalo de nuevo.");
    } finally {
      setGuardando(false);
    }
  }

  const cambios =
    modo === "primer-uso" ||
    activosIniciales.length !== seleccion.size ||
    activosIniciales.some((n) => !seleccion.has(normalizar(n)));

  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="mb-3 font-semibold">Toca para marcar o desmarcar</legend>
        <ul className="flex flex-wrap gap-2">
          {[...opciones.entries()].map(([clave, p]) => (
            <li key={clave}>
              <button
                type="button"
                className="boton rounded-full"
                aria-pressed={seleccion.has(clave)}
                onClick={() => alternar(p)}
              >
                {seleccion.has(clave) && <span aria-hidden="true">✓</span>}
                {p.nombre}
              </button>
            </li>
          ))}
        </ul>
      </fieldset>

      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          anadirPropio();
        }}
      >
        <div className="min-w-56 flex-1">
          <label htmlFor="producto-propio" className="mb-1 block font-semibold">
            Añadir otro producto
          </label>
          <input
            id="producto-propio"
            className="campo"
            value={propio}
            maxLength={80}
            placeholder="p. ej. comino, vinagre…"
            onChange={(e) => setPropio(e.target.value)}
          />
        </div>
        <button type="submit" className="boton" disabled={!propio.trim()}>
          Añadir
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          className="boton boton-primario boton-grande"
          onClick={guardar}
          disabled={guardando || !cambios || (modo === "primer-uso" && seleccion.size === 0)}
        >
          {guardando ? "Guardando…" : textoBoton}
        </button>
        <p role="status" className="text-texto-suave">
          {mensaje ?? `${seleccion.size} ${seleccion.size === 1 ? "producto marcado" : "productos marcados"}`}
        </p>
      </div>
    </div>
  );
}

/** Guarda la selección: añade/reactiva lo marcado y desactiva lo desmarcado. */
export async function guardarDespensa(
  productos: { nombre: string; categoria: Categoria }[],
  quitar: number[],
): Promise<void> {
  const peticiones: Promise<Response>[] = [];
  if (productos.length > 0) {
    peticiones.push(
      fetch("/api/despensa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productos }),
      }),
    );
  }
  for (const id of quitar) {
    peticiones.push(
      fetch(`/api/despensa/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activo: false }),
      }),
    );
  }
  const respuestas = await Promise.all(peticiones);
  if (respuestas.some((r) => !r.ok)) throw new Error("Error al guardar la despensa");
}
