"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import type { ModoCocina, PasoRobot, Receta } from "@/lib/tipos";
import { useFormaCocinar } from "@/lib/useRaciones";

import { IconoCerrar, IconoReloj } from "./iconos";

export const NOTA_ORIENTATIVO = "Orientativo: ajusta según tu robot";

/** "GUISOS · 25 min · 160 °C", o "Fuera del robot" si el paso no usa programa. */
export function EtiquetaPrograma({ paso, grande = false }: { paso: PasoRobot; grande?: boolean }) {
  const tam = grande ? "px-4 py-1.5 text-lg" : "px-3 py-0.5 text-sm";
  if (!paso.programa) {
    return (
      <span className={`inline-block rounded-full border-2 border-dashed border-borde font-semibold text-texto-suave ${tam}`}>
        Fuera del robot{paso.minutos ? ` · ${paso.minutos} min` : ""}
      </span>
    );
  }
  const partes = [paso.programa.toUpperCase(), paso.minutos ? `${paso.minutos} min` : null, paso.temperatura];
  return (
    <span className={`inline-block rounded-full bg-acento font-bold tracking-wide text-acento-texto ${tam}`}>
      {partes.filter(Boolean).join(" · ")}
    </span>
  );
}

/** Versión que se muestra por defecto según la preferencia y si existe la de robot. */
export function versionPorDefecto(receta: Receta, preferencia: ReturnType<typeof useFormaCocinar>[0]): ModoCocina {
  return preferencia === "robot" && receta.pasosRobot ? "robot" : "mano";
}

/** Pasos numerados de la ficha, a mano o con el robot. */
export function ListaPasos({ receta, version }: { receta: Receta; version: ModoCocina }) {
  if (version === "robot" && receta.pasosRobot) {
    return (
      <>
        <p className="mb-3 text-sm text-texto-suave">{NOTA_ORIENTATIVO}</p>
        <ol className="space-y-4">
          {receta.pasosRobot.map((paso, i) => {
            const fuera = !paso.programa;
            return (
              <li key={i} className={`flex gap-3 ${fuera ? "rounded-xl border-2 border-dashed border-borde p-3" : ""}`}>
                <span
                  aria-hidden="true"
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full font-bold ${
                    fuera ? "border-2 border-borde text-texto-suave" : "bg-acento-suave"
                  }`}
                >
                  {i + 1}
                </span>
                <div className="space-y-1">
                  <span className="sr-only">Paso {i + 1}: </span>
                  <EtiquetaPrograma paso={paso} />
                  <p>{paso.texto}</p>
                </div>
              </li>
            );
          })}
        </ol>
        {receta.robotNota && (
          <div className="mt-5 rounded-xl border border-borde border-l-4 border-l-acento bg-superficie p-4">
            <h4 className="mb-1 font-semibold">Con el robot</h4>
            <p className="text-texto-suave">{receta.robotNota}</p>
          </div>
        )}
      </>
    );
  }
  return (
    <ol className="space-y-4">
      {receta.pasos.map((paso, i) => (
        <li key={i} className="flex gap-3">
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-acento-suave font-bold"
          >
            {i + 1}
          </span>
          <div>
            <span className="sr-only">Paso {i + 1}: </span>
            {paso.texto}
            {paso.minutos !== null && (
              <span className="ml-2 inline-flex items-center gap-1 text-sm whitespace-nowrap text-texto-suave">
                <IconoReloj className="size-4" /> {paso.minutos} min
              </span>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Selector "A mano / Robot" (solo si la receta tiene versión robot). */
export function SelectorVersion({
  receta,
  version,
  onCambiar,
}: {
  receta: Receta;
  version: ModoCocina;
  onCambiar: (v: ModoCocina) => void;
}) {
  if (!receta.pasosRobot) {
    return <span className="text-sm text-texto-suave">Esta receta es mejor a mano</span>;
  }
  return (
    <div role="group" aria-label="Versión de los pasos" className="segmentado">
      <button type="button" aria-pressed={version === "mano"} onClick={() => onCambiar("mano")}>
        A mano
      </button>
      <button type="button" aria-pressed={version === "robot"} onClick={() => onCambiar("robot")}>
        Robot
      </button>
    </div>
  );
}

/**
 * Botón "Empezar a cocinar". Con "Preguntar siempre" abre el diálogo
 * "¿Cómo quieres hacerla?"; con una preferencia, entra directamente en esa
 * forma (en el modo cocina se puede cambiar).
 */
export function BotonEmpezar({ receta, version }: { receta: Receta; version: ModoCocina }) {
  const router = useRouter();
  const [preferencia] = useFormaCocinar();
  const dialogo = useRef<HTMLDialogElement>(null);
  const tieneRobot = receta.pasosRobot !== null;

  const ir = (modo: ModoCocina) => {
    dialogo.current?.close();
    router.push(`/cocina/${receta.id}?modo=${modo === "robot" && tieneRobot ? "robot" : "mano"}`);
  };

  // Cierra el diálogo si la pantalla queda oculta (navegación con Activity).
  useEffect(() => {
    const d = dialogo.current;
    return () => d?.close();
  }, []);

  return (
    <>
      <button
        type="button"
        className="boton boton-primario boton-grande"
        onClick={() => (preferencia === "preguntar" ? dialogo.current?.showModal() : ir(preferencia))}
      >
        Empezar a cocinar
      </button>
      <dialog
        ref={dialogo}
        aria-labelledby={`titulo-modo-${receta.id}`}
        className="m-auto w-[min(92vw,32rem)] rounded-3xl border border-borde bg-superficie p-6 text-texto backdrop:bg-black/50"
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <h2 id={`titulo-modo-${receta.id}`} className="text-2xl font-bold">
            ¿Cómo quieres hacerla?
          </h2>
          <button type="button" className="boton px-3" aria-label="Cancelar" onClick={() => dialogo.current?.close()}>
            <IconoCerrar className="size-5" />
          </button>
        </div>
        <div className="grid gap-3">
          <button
            type="button"
            autoFocus={version === "mano" || !tieneRobot}
            className={`boton boton-grande min-h-20 text-xl ${version === "mano" || !tieneRobot ? "boton-primario" : ""}`}
            onClick={() => ir("mano")}
          >
            A mano
          </button>
          {tieneRobot ? (
            <button
              type="button"
              autoFocus={version === "robot"}
              className={`boton boton-grande min-h-20 text-xl ${version === "robot" ? "boton-primario" : ""}`}
              onClick={() => ir("robot")}
            >
              Con el robot (Delicook)
            </button>
          ) : (
            <p className="text-center text-texto-suave">Esta receta es mejor a mano</p>
          )}
        </div>
      </dialog>
    </>
  );
}
