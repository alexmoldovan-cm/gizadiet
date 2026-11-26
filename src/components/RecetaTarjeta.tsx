"use client";

import { useId, useState } from "react";

import { ETIQUETA_TIPO, type ModoCocina, type Receta } from "@/lib/tipos";
import { useFormaCocinar, type Raciones } from "@/lib/useRaciones";

import { IconoReloj } from "./iconos";
import { BotonEmpezar, ListaPasos, SelectorVersion, versionPorDefecto } from "./Robot";
import { Valoracion, type CambioReceta } from "./Valoracion";

export function EtiquetaTipo({ tipo }: { tipo: Receta["tipo"] }) {
  const estilo = tipo === "COMIDA_TERMO" ? "bg-comida text-comida-texto" : "bg-cena text-cena-texto";
  return (
    <span className={`inline-block rounded-full px-3 py-0.5 text-sm font-semibold ${estilo}`}>
      {ETIQUETA_TIPO[tipo]}
    </span>
  );
}

function Bloque({ titulo, children, tono }: { titulo: string; children: string; tono: "termo" | "seguridad" | "completa" }) {
  const estilos = {
    termo: "border-l-comida-texto",
    seguridad: "border-l-negativo",
    completa: "border-l-acento",
  } as const;
  return (
    <div className={`rounded-xl border border-borde border-l-4 bg-superficie p-4 ${estilos[tono]}`}>
      <h3 className="mb-1 font-semibold">{titulo}</h3>
      <p className="text-texto-suave">{children}</p>
    </div>
  );
}

type Props = {
  receta: Receta;
  raciones: Raciones;
  onCambiar?: (cambio: CambioReceta) => void;
};

export function RecetaTarjeta({ receta, raciones, onCambiar }: Props) {
  const idTitulo = useId();
  const [preferencia] = useFormaCocinar();
  const [versionElegida, setVersionElegida] = useState<ModoCocina | null>(null);
  const version = receta.pasosRobot ? (versionElegida ?? versionPorDefecto(receta, preferencia)) : "mano";
  return (
    <article aria-labelledby={idTitulo} className="tarjeta p-5 sm:p-7">
      <header className="mb-6">
        <EtiquetaTipo tipo={receta.tipo} />
        <h2 id={idTitulo} className="mt-2 text-2xl leading-tight font-bold sm:text-3xl">
          {receta.nombre}
        </h2>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-texto-suave">
          <span className="inline-flex items-center gap-1">
            <IconoReloj className="size-5" /> {receta.tiempoMin} min
          </span>
          <span>Proteína: {receta.proteinaPrincipal}</span>
        </p>
      </header>

      <div className="grid gap-8 md:landscape:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section aria-label="Ingredientes">
          <h3 className="text-xl font-semibold">Ingredientes</h3>
          <p className="mb-3 text-sm text-texto-suave">
            {raciones === "peque" ? "Solo la peque" : "Peque + 2 adultos"} · Cantidades orientativas
          </p>
          <ul className="divide-y divide-borde">
            {receta.ingredientes.map((ing, i) => (
              <li key={i} className="flex flex-wrap justify-between gap-x-4 py-2">
                <span>{ing.nombre}</span>
                <span className="text-texto-suave">
                  {raciones === "peque" ? ing.cantidadPeque : ing.cantidadFamilia}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="Pasos">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xl font-semibold">Pasos</h3>
            <SelectorVersion receta={receta} version={version} onCambiar={setVersionElegida} />
          </div>
          <ListaPasos receta={receta} version={version} />
        </section>
      </div>

      <div className="mt-8 grid gap-3 lg:grid-cols-3">
        {receta.consejoTermo && (
          <Bloque titulo="Consejo para el termo" tono="termo">
            {receta.consejoTermo}
          </Bloque>
        )}
        {receta.seguridad && (
          <Bloque titulo="Seguridad" tono="seguridad">
            {receta.seguridad}
          </Bloque>
        )}
        {receta.porQueEsCompleta && (
          <Bloque titulo="Por qué es completa" tono="completa">
            {receta.porQueEsCompleta}
          </Bloque>
        )}
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        {onCambiar ? <Valoracion receta={receta} onCambiar={onCambiar} /> : <div />}
        <BotonEmpezar receta={receta} version={version} />
      </div>
    </article>
  );
}
