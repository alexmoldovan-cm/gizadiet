"use client";

import { useState } from "react";

import { EditorDespensa, guardarDespensa } from "@/components/EditorDespensa";
import type { ProductoDespensa } from "@/lib/tipos";

export function DespensaAjustes({ inicial }: { inicial: ProductoDespensa[] }) {
  const [guardados, setGuardados] = useState(inicial);
  const [version, setVersion] = useState(0);
  return (
    <>
      <EditorDespensa
      key={version}
      guardados={guardados}
      modo="ajustes"
      textoBoton="Guardar cambios"
      onGuardar={async (productos, quitar) => {
        await guardarDespensa(productos, quitar);
        const res = await fetch("/api/despensa", { cache: "no-store" });
        if (res.ok) {
          const json = (await res.json()) as { despensa: ProductoDespensa[] };
          setGuardados(json.despensa);
          setVersion((v) => v + 1);
        }
      }}
      />
      {version > 0 && (
        <p role="status" className="mt-4 font-semibold text-acento-fuerte">
          Cambios guardados
        </p>
      )}
    </>
  );
}
