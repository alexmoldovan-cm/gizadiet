"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";

import { IconoCerrar, IconoFlechaDer, IconoFlechaIzq, IconoLista, IconoReloj } from "@/components/iconos";
import { EtiquetaTipo } from "@/components/RecetaTarjeta";
import { EtiquetaPrograma, NOTA_ORIENTATIVO } from "@/components/Robot";
import { formatear, reducir, restante, type Temporizador } from "@/lib/temporizadores";
import type { ModoCocina as Modo, PasoRobot, Receta } from "@/lib/tipos";
import { useRaciones } from "@/lib/useRaciones";

import { useAlarma, useMantenerPantalla } from "./useDispositivo";

/** El aviso sonoro se repite mientras haya un temporizador terminado sin atender, hasta 1 minuto. */
const REPETIR_AVISO_MS = 3_000;
const MAX_AVISO_MS = 60_000;

type PasoVista = { texto: string; minutos: number | null; robot: PasoRobot | null };

export function ModoCocina({
  receta,
  fecha,
  modoInicial,
}: {
  receta: Receta & { fecha: string };
  fecha: string;
  modoInicial: Modo;
}) {
  const router = useRouter();
  const [raciones, setRaciones] = useRaciones();
  const [paso, setPaso] = useState(0);
  const tieneRobot = receta.pasosRobot !== null;
  const [modo, setModo] = useState<Modo>(modoInicial === "robot" && tieneRobot ? "robot" : "mano");
  const soloMano = modoInicial === "robot" && !tieneRobot;
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [temporizadores, despachar] = useReducer(reducir, []);
  const [ahora, setAhora] = useState(() => Date.now());
  const contador = useRef(0);
  const { desbloquear, sonar } = useAlarma();

  useMantenerPantalla();

  const pasos: PasoVista[] =
    modo === "robot" && receta.pasosRobot
      ? receta.pasosRobot.map((p) => ({ texto: p.texto, minutos: p.minutos, robot: p }))
      : receta.pasos.map((p) => ({ texto: p.texto, minutos: p.minutos, robot: null }));
  const total = pasos.length;
  const actual = pasos[paso];

  const cambiarModo = (m: Modo) => {
    setModo(m);
    setPaso(0);
  };

  // ------------------------------------------------------------ reloj
  const hayCorriendo = temporizadores.some((t) => t.estado === "corriendo");
  useEffect(() => {
    if (!hayCorriendo) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setAhora(t);
      despachar({ tipo: "comprobar", ahora: t });
    }, 250);
    return () => window.clearInterval(id);
  }, [hayCorriendo]);

  // ------------------------------------------------------------ aviso
  const terminados = temporizadores.filter((t) => t.estado === "terminado").map((t) => t.id).join(",");
  useEffect(() => {
    if (!terminados) return;
    sonar();
    const inicio = Date.now();
    const id = window.setInterval(() => {
      if (Date.now() - inicio > MAX_AVISO_MS) window.clearInterval(id);
      else sonar();
    }, REPETIR_AVISO_MS);
    return () => window.clearInterval(id);
  }, [terminados, sonar]);

  // ------------------------------------------------------------ acciones
  const crear = useCallback(
    (etiqueta: string, minutos: number, pasoIndice: number | null, iniciar: boolean, modoPaso?: Modo) => {
      desbloquear();
      contador.current += 1;
      const t = Date.now();
      setAhora(t);
      despachar({
        tipo: "crear",
        id: `t${contador.current}`,
        etiqueta,
        paso: pasoIndice,
        modo: modoPaso,
        minutos,
        ahora: t,
        iniciar,
      });
    },
    [desbloquear],
  );

  const accion = useCallback(
    (tipo: "iniciar" | "pausar" | "reiniciar" | "quitar", id: string) => {
      const t = Date.now();
      setAhora(t);
      if (tipo === "iniciar") desbloquear();
      if (tipo === "iniciar" || tipo === "pausar") despachar({ tipo, id, ahora: t });
      else despachar({ tipo, id });
    },
    [desbloquear],
  );

  const ajustar = useCallback((id: string, minutos: number) => {
    const t = Date.now();
    setAhora(t);
    despachar({ tipo: "ajustar", id, minutos, ahora: t });
  }, []);

  const salir = useCallback(() => {
    const activos = temporizadores.some((t) => t.estado === "corriendo" || t.estado === "pausado");
    if (activos && !window.confirm("Hay temporizadores en marcha. ¿Salir del modo cocina?")) return;
    if (window.history.length > 1) router.back();
    else router.push(`/menu/${fecha}`);
  }, [temporizadores, router, fecha]);

  // Flechas del teclado para cambiar de paso.
  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      if (e.key === "ArrowRight") setPaso((p) => Math.min(total - 1, p + 1));
      if (e.key === "ArrowLeft") setPaso((p) => Math.max(0, p - 1));
      if (e.key === "Escape") setPanelAbierto(false);
    };
    window.addEventListener("keydown", alPulsar);
    return () => window.removeEventListener("keydown", alPulsar);
  }, [total]);

  const temporizadorPaso = temporizadores.find((t) => t.paso === paso && (t.modo ?? "mano") === modo);
  const etiquetaPaso = actual?.robot?.programa
    ? `Paso ${paso + 1} · ${actual.robot.programa}`
    : `Paso ${paso + 1}${modo === "robot" ? " (robot)" : ""}`;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-fondo">
      {/* ---------------------------------------------------- cabecera */}
      <header className="flex items-center gap-3 border-b border-borde bg-superficie px-3 py-2 sm:px-5">
        <button type="button" onClick={salir} className="boton border-transparent px-3" aria-label="Salir del modo cocina">
          <IconoCerrar />
        </button>
        <div className="min-w-0 flex-1">
          <EtiquetaTipo tipo={receta.tipo} />
          <h1 className="truncate text-lg font-bold sm:text-xl">{receta.nombre}</h1>
        </div>
        {tieneRobot && (
          <div role="group" aria-label="Forma de cocinar" className="segmentado">
            <button type="button" aria-pressed={modo === "mano"} onClick={() => cambiarModo("mano")}>
              A mano
            </button>
            <button type="button" aria-pressed={modo === "robot"} onClick={() => cambiarModo("robot")}>
              Robot
            </button>
          </div>
        )}
        <button
          type="button"
          className="boton"
          aria-expanded={panelAbierto}
          aria-controls="panel-ingredientes"
          onClick={() => setPanelAbierto((v) => !v)}
        >
          <IconoLista className="size-6" /> <span className="hidden sm:inline">Ingredientes</span>
          <span className="sr-only sm:hidden">Ingredientes</span>
        </button>
      </header>

      {/* ---------------------------------------------------- temporizadores */}
      <section
        aria-label="Temporizadores"
        className="flex max-h-[40vh] flex-wrap items-stretch gap-2 overflow-y-auto border-b border-borde bg-superficie-2 px-3 py-2 sm:px-5"
      >
        {temporizadores.map((t) => (
          <FichaTemporizador
            key={t.id}
            t={t}
            ahora={ahora}
            onAccion={accion}
            onAjustar={ajustar}
            onIr={
              t.paso !== null
                ? () => {
                    setModo(t.modo ?? "mano");
                    setPaso(t.paso as number);
                  }
                : undefined
            }
          />
        ))}
        <button
          type="button"
          className="boton shrink-0 self-center"
          onClick={() => crear("Temporizador libre", 5, null, false)}
        >
          <IconoReloj className="size-5" /> Temporizador libre
        </button>
      </section>

      <div className="relative flex min-h-0 flex-1">
        {/* ------------------------------------------------ paso actual */}
        <main className="flex min-w-0 flex-1 flex-col overflow-y-auto px-5 py-6 sm:px-10">
          {soloMano && paso === 0 && (
            <p className="mb-4 rounded-xl bg-aviso px-4 py-2 font-semibold text-aviso-texto">Esta receta es mejor a mano.</p>
          )}
          <p className="mb-4 text-lg font-semibold text-texto-suave" aria-live="polite">
            Paso {paso + 1} de {total}
            {modo === "robot" && <span className="ml-2 font-normal">· Con el robot</span>}
          </p>
          {modo === "robot" && actual?.robot && (
            <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1">
              <EtiquetaPrograma paso={actual.robot} grande />
              <span className="text-sm text-texto-suave">{NOTA_ORIENTATIVO}</span>
            </div>
          )}
          {actual ? (
            <p
              className={`text-3xl leading-snug font-medium sm:text-4xl lg:text-5xl lg:leading-tight ${
                modo === "robot" && !actual.robot?.programa ? "rounded-2xl border-2 border-dashed border-borde p-5" : ""
              }`}
            >
              {actual.texto}
            </p>
          ) : (
            <p className="text-2xl">Esta receta no tiene pasos.</p>
          )}
          {modo === "robot" && paso === 0 && receta.robotNota && (
            <p className="mt-6 rounded-xl border border-borde border-l-4 border-l-acento bg-superficie p-4 text-lg">
              <span className="font-semibold">Con el robot: </span>
              {receta.robotNota}
            </p>
          )}

          {actual?.minutos != null && (
            <div className="mt-8">
              {temporizadorPaso ? (
                <p className="text-texto-suave">El temporizador de este paso está arriba, en la franja.</p>
              ) : (
                <button
                  type="button"
                  className="boton boton-primario boton-grande"
                  onClick={() => crear(etiquetaPaso, actual.minutos as number, paso, true, modo)}
                >
                  <IconoReloj className="size-6" /> Iniciar temporizador de {actual.minutos} min
                </button>
              )}
            </div>
          )}
        </main>

        {/* ------------------------------------------------ ingredientes */}
        <aside
          id="panel-ingredientes"
          aria-label="Ingredientes"
          hidden={!panelAbierto}
          className="absolute inset-y-0 right-0 z-10 w-full max-w-md overflow-y-auto border-l border-borde bg-superficie p-5 shadow-xl sm:w-96"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-xl font-bold">Ingredientes</h2>
            <button type="button" className="boton px-3" onClick={() => setPanelAbierto(false)} aria-label="Cerrar ingredientes">
              <IconoCerrar className="size-6" />
            </button>
          </div>
          <div role="group" aria-label="Raciones" className="segmentado mb-2 w-full">
            <button type="button" className="flex-1" aria-pressed={raciones === "peque"} onClick={() => setRaciones("peque")}>
              Solo la peque
            </button>
            <button type="button" className="flex-1" aria-pressed={raciones === "familia"} onClick={() => setRaciones("familia")}>
              Peque + 2
            </button>
          </div>
          <p className="mb-3 text-sm text-texto-suave">Cantidades orientativas</p>
          <ul className="divide-y divide-borde">
            {receta.ingredientes.map((ing, i) => (
              <li key={i} className="py-2">
                <span className="block font-medium">{ing.nombre}</span>
                <span className="text-texto-suave">{raciones === "peque" ? ing.cantidadPeque : ing.cantidadFamilia}</span>
              </li>
            ))}
          </ul>
          {modo === "robot" && receta.robotNota && (
            <p className="mt-4 rounded-xl bg-superficie-2 p-3 text-sm">
              <span className="font-semibold">Con el robot: </span>
              {receta.robotNota}
            </p>
          )}
        </aside>
      </div>

      {/* ---------------------------------------------------- navegación */}
      <nav aria-label="Pasos" className="grid grid-cols-2 gap-3 border-t border-borde bg-superficie p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5">
        <button
          type="button"
          className="boton min-h-16 text-lg"
          disabled={paso === 0}
          onClick={() => setPaso((p) => Math.max(0, p - 1))}
        >
          <IconoFlechaIzq /> Anterior
        </button>
        {paso < total - 1 ? (
          <button
            type="button"
            className="boton boton-primario min-h-16 text-lg"
            onClick={() => setPaso((p) => Math.min(total - 1, p + 1))}
          >
            Siguiente <IconoFlechaDer />
          </button>
        ) : (
          <button type="button" className="boton boton-primario min-h-16 text-lg" onClick={salir}>
            Terminar
          </button>
        )}
      </nav>
    </div>
  );
}

function FichaTemporizador({
  t,
  ahora,
  onAccion,
  onAjustar,
  onIr,
}: {
  t: Temporizador;
  ahora: number;
  onAccion: (tipo: "iniciar" | "pausar" | "reiniciar" | "quitar", id: string) => void;
  onAjustar: (id: string, minutos: number) => void;
  onIr?: () => void;
}) {
  const terminado = t.estado === "terminado";
  const ms = restante(t, ahora);
  const estilo = terminado
    ? "border-negativo bg-negativo-suave"
    : t.estado === "corriendo"
      ? "border-acento bg-superficie"
      : "border-borde bg-superficie";

  return (
    <div role="group" aria-label={`${t.etiqueta}: ${formatear(ms)}`} className={`flex shrink-0 items-center gap-1 rounded-2xl border-2 px-2 py-1 ${estilo}`}>
      <div className="px-1 text-center">
        {onIr ? (
          <button type="button" onClick={onIr} className="block min-h-6 text-sm font-semibold text-texto-suave underline-offset-2 hover:underline">
            {t.etiqueta}
          </button>
        ) : (
          <span className="block text-sm font-semibold text-texto-suave">{t.etiqueta}</span>
        )}
        <span className={`block text-2xl font-bold tabular-nums ${terminado ? "text-negativo" : ""}`}>
          {terminado ? "¡Listo!" : formatear(ms)}
        </span>
        {terminado && (
          <span role="alert" className="sr-only">
            {t.etiqueta} ha terminado
          </span>
        )}
      </div>
      {!terminado && (
        <>
          <button type="button" className="boton px-2.5" onClick={() => onAjustar(t.id, -1)} aria-label={`Restar 1 minuto a ${t.etiqueta}`}>
            −1
          </button>
          <button type="button" className="boton px-2.5" onClick={() => onAjustar(t.id, 1)} aria-label={`Sumar 1 minuto a ${t.etiqueta}`}>
            +1
          </button>
        </>
      )}
      {t.estado === "corriendo" ? (
        <button type="button" className="boton" onClick={() => onAccion("pausar", t.id)}>
          Pausar
        </button>
      ) : t.estado === "pausado" ? (
        <button type="button" className="boton boton-primario" onClick={() => onAccion("iniciar", t.id)}>
          Reanudar
        </button>
      ) : t.estado === "listo" ? (
        <button type="button" className="boton boton-primario" onClick={() => onAccion("iniciar", t.id)}>
          Iniciar
        </button>
      ) : null}
      {t.estado !== "listo" && (
        <button type="button" className="boton" onClick={() => onAccion("reiniciar", t.id)}>
          Reiniciar
        </button>
      )}
      <button type="button" className="boton px-2.5" onClick={() => onAccion("quitar", t.id)} aria-label={`Quitar ${t.etiqueta}`}>
        <IconoCerrar className="size-5" />
      </button>
    </div>
  );
}
