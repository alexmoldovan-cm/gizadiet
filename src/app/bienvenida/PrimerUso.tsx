"use client";

import { useRouter } from "next/navigation";

import { EditorDespensa, SUGERENCIAS, guardarDespensa } from "@/components/EditorDespensa";

// Primer uso: arranca con lo más habitual ya marcado para ir rápido.
const MARCADOS_POR_DEFECTO = new Set(["aceite de oliva", "sal", "ajo", "cebolla", "arroz", "pasta", "huevos", "leche"]);

export function PrimerUso() {
  const router = useRouter();
  const iniciales = SUGERENCIAS.filter((s) => MARCADOS_POR_DEFECTO.has(s.nombre)).map((s, i) => ({
    id: -1 - i,
    nombre: s.nombre,
    categoria: s.categoria,
    activo: true,
  }));
  return (
    <EditorDespensa
      guardados={iniciales}
      modo="primer-uso"
      textoBoton="Guardar y ver el menú"
      onGuardar={async (productos) => {
        await guardarDespensa(productos, []);
        router.replace("/");
      }}
    />
  );
}
