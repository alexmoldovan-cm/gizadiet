"use client";

import type { PreferenciaCocina } from "@/lib/tipos";
import { useFormaCocinar } from "@/lib/useRaciones";

const OPCIONES: { valor: PreferenciaCocina; etiqueta: string }[] = [
  { valor: "preguntar", etiqueta: "Preguntar siempre" },
  { valor: "mano", etiqueta: "A mano" },
  { valor: "robot", etiqueta: "Robot" },
];

export function FormaCocinar() {
  const [preferencia, setPreferencia] = useFormaCocinar();
  return (
    <>
      <div role="group" aria-label="Forma de cocinar preferida" className="segmentado flex-wrap">
        {OPCIONES.map((o) => (
          <button key={o.valor} type="button" aria-pressed={preferencia === o.valor} onClick={() => setPreferencia(o.valor)}>
            {o.etiqueta}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-texto-suave" role="status">
        {preferencia === "preguntar"
          ? "Al pulsar «Empezar a cocinar» la app preguntará cada vez."
          : `Las recetas se abrirán ${preferencia === "robot" ? "con el robot (si tienen esa versión)" : "a mano"}. Siempre podrás cambiarlo en la ficha o en el modo cocina.`}
      </p>
    </>
  );
}
