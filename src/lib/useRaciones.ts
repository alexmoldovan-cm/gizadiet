"use client";

import { useCallback, useSyncExternalStore } from "react";

import type { PreferenciaCocina } from "./tipos";

// Preferencias por tablet (se recuerdan en el navegador; si no se puede
// guardar, duran lo que dure la visita).

function crearPreferencia<T extends string>(clave: string, valores: readonly T[], defecto: T) {
  const oyentes = new Set<() => void>();
  let enMemoria: T = defecto;

  const leer = (): T => {
    try {
      const v = localStorage.getItem(clave);
      return (valores as readonly string[]).includes(v ?? "") ? (v as T) : enMemoria;
    } catch {
      return enMemoria;
    }
  };

  const suscribir = (oyente: () => void) => {
    oyentes.add(oyente);
    window.addEventListener("storage", oyente);
    return () => {
      oyentes.delete(oyente);
      window.removeEventListener("storage", oyente);
    };
  };

  return function usePreferencia(): [T, (v: T) => void] {
    const valor = useSyncExternalStore(suscribir, leer, () => defecto);
    const cambiar = useCallback((v: T) => {
      enMemoria = v;
      try {
        localStorage.setItem(clave, v);
      } catch {
        // Sin almacenamiento (modo privado).
      }
      oyentes.forEach((o) => o());
    }, []);
    return [valor, cambiar];
  };
}

export type Raciones = "peque" | "familia";

export const useRaciones = crearPreferencia<Raciones>("raciones", ["peque", "familia"], "familia");

export const useFormaCocinar = crearPreferencia<PreferenciaCocina>(
  "forma-cocinar",
  ["preguntar", "mano", "robot"],
  "preguntar",
);
