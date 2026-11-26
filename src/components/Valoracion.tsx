"use client";

import { useEffect, useId, useRef, useState } from "react";

import type { Receta, Valoracion as TipoValoracion } from "@/lib/tipos";

export type CambioReceta = {
  valoracion?: TipoValoracion | null;
  favorita?: boolean;
  nota?: string | null;
};

type Props = {
  receta: Receta;
  onCambiar: (cambio: CambioReceta) => void;
};

export function Valoracion({ receta, onCambiar }: Props) {
  const idNota = useId();
  const [borrador, setBorrador] = useState(receta.nota ?? "");
  const [editando, setEditando] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const temporizador = useRef<number | undefined>(undefined);

  // La nota puede cambiar desde la otra tablet: solo se sobrescribe el
  // borrador si no lo estamos editando aquí.
  const notaServidor = receta.nota ?? "";
  const [notaPrevia, setNotaPrevia] = useState(notaServidor);
  if (!editando && notaServidor !== notaPrevia) {
    setNotaPrevia(notaServidor);
    setBorrador(notaServidor);
  }

  useEffect(() => () => window.clearTimeout(temporizador.current), []);

  function guardarNota(texto: string) {
    window.clearTimeout(temporizador.current);
    if (texto.trim() === notaServidor.trim()) return;
    onCambiar({ nota: texto.trim() || null });
    setNotaPrevia(texto.trim());
    setGuardado(true);
  }

  const alternar = (v: TipoValoracion) =>
    onCambiar({ valoracion: receta.valoracion === v ? null : v });

  return (
    <section
      aria-label={`Valoración de ${receta.nombre}`}
      className="rounded-2xl border border-borde bg-superficie-2 p-4"
    >
      <p className="mb-3 font-semibold">¿Qué tal le sentó?</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="boton"
          aria-pressed={receta.valoracion === "LE_GUSTO"}
          onClick={() => alternar("LE_GUSTO")}
        >
          <span aria-hidden="true">👍</span> Le gustó
        </button>
        <button
          type="button"
          className="boton"
          aria-pressed={receta.valoracion === "NO_LE_GUSTO"}
          onClick={() => alternar("NO_LE_GUSTO")}
        >
          <span aria-hidden="true">👎</span> No le gustó
        </button>
        <button
          type="button"
          className="boton"
          aria-pressed={receta.favorita}
          onClick={() => onCambiar({ favorita: !receta.favorita })}
        >
          <span aria-hidden="true">{receta.favorita ? "⭐" : "☆"}</span> Favorita
        </button>
      </div>

      <label htmlFor={idNota} className="mt-4 mb-1 block text-sm font-semibold text-texto-suave">
        Nota (opcional)
      </label>
      <textarea
        id={idNota}
        rows={2}
        maxLength={500}
        className="campo resize-y"
        placeholder="Le echamos menos cebolla, no se lo comió…"
        value={borrador}
        onFocus={() => setEditando(true)}
        onChange={(e) => {
          const texto = e.target.value;
          setBorrador(texto);
          setGuardado(false);
          window.clearTimeout(temporizador.current);
          temporizador.current = window.setTimeout(() => guardarNota(texto), 1200);
        }}
        onBlur={() => {
          setEditando(false);
          guardarNota(borrador);
        }}
      />
      <p className="mt-1 min-h-6 text-sm text-texto-suave" role="status">
        {guardado ? "Nota guardada" : ""}
      </p>
    </section>
  );
}
