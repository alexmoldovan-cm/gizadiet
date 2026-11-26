"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Mantiene la pantalla encendida mientras el modo cocina está abierto.
 * Si el navegador no soporta Wake Lock (o lo deniega), no pasa nada.
 */
export function useMantenerPantalla() {
  useEffect(() => {
    let candado: WakeLockSentinel | null = null;
    let activo = true;

    async function pedir() {
      try {
        if (!("wakeLock" in navigator) || document.visibilityState !== "visible") return;
        candado = await navigator.wakeLock.request("screen");
        if (!activo) void candado.release();
      } catch {
        // Alternativa silenciosa: la pantalla se apagará según el sistema.
      }
    }

    // El candado se pierde al ocultar la pestaña: se vuelve a pedir al volver.
    const alVolver = () => {
      if (document.visibilityState === "visible") void pedir();
    };

    void pedir();
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      activo = false;
      document.removeEventListener("visibilitychange", alVolver);
      void candado?.release().catch(() => {});
    };
  }, []);
}

/**
 * Aviso sonoro (Web Audio, sin archivos) + vibración si el dispositivo puede.
 * iOS solo permite sonar si el audio se ha "desbloqueado" con un toque, por
 * eso `desbloquear()` se llama al iniciar cualquier temporizador.
 */
export function useAlarma() {
  const contexto = useRef<AudioContext | null>(null);

  const desbloquear = useCallback(() => {
    try {
      if (!contexto.current) {
        const Ctx =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return;
        contexto.current = new Ctx();
      }
      if (contexto.current.state === "suspended") void contexto.current.resume();
    } catch {
      // Sin audio disponible.
    }
  }, []);

  const sonar = useCallback(() => {
    const ctx = contexto.current;
    if (ctx) {
      try {
        if (ctx.state === "suspended") void ctx.resume();
        const t0 = ctx.currentTime + 0.05;
        // Tres pitidos dobles, agudos y claros.
        for (let i = 0; i < 3; i++) {
          for (const [desfase, freq] of [
            [0, 880],
            [0.18, 1175],
          ] as const) {
            const inicio = t0 + i * 0.6 + desfase;
            const osc = ctx.createOscillator();
            const gan = ctx.createGain();
            osc.type = "sine";
            osc.frequency.value = freq;
            gan.gain.setValueAtTime(0.0001, inicio);
            gan.gain.exponentialRampToValueAtTime(0.5, inicio + 0.02);
            gan.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.16);
            osc.connect(gan).connect(ctx.destination);
            osc.start(inicio);
            osc.stop(inicio + 0.18);
          }
        }
      } catch {
        // Ignorar: al menos queda el aviso visual.
      }
    }
    try {
      navigator.vibrate?.([300, 150, 300, 150, 600]);
    } catch {
      // Sin vibración (p. ej. iPad).
    }
  }, []);

  useEffect(() => () => void contexto.current?.close().catch(() => {}), []);

  return { desbloquear, sonar };
}
