"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

const INTERVALO_MS = 15_000;

/**
 * Mantiene unos datos sincronizados con el servidor entre tablets:
 *  · refresca cada 15 s, pero SOLO con la pestaña visible (con la pantalla
 *    apagada no despierta a la base de datos),
 *  · refresca al volver a la pestaña o recuperar la conexión,
 *  · `mutar` aplica el cambio al instante (optimista), lo envía y después
 *    vuelve a leer del servidor. Si falla, la relectura deshace el cambio.
 */
export function useSincronizado<T>(url: string, inicial: T) {
  const [datos, setDatos] = useState<T>(inicial);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const pendientes = useRef(0);
  const generacion = useRef(0);
  const urlCargada = useRef(url);
  const router = useRouter();

  const refrescar = useCallback(async () => {
    const gen = generacion.current;
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/pin");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const json = (await res.json()) as T;
      // Si mientras tanto hubo un cambio local, esta respuesta ya es vieja.
      if (gen !== generacion.current || pendientes.current > 0) return;
      urlCargada.current = url;
      setDatos(json);
      setError(null);
    } catch {
      setError("Sin conexión. Reintentando…");
    } finally {
      setCargando(false);
    }
  }, [url, router]);

  useEffect(() => {
    let temporizador: number | undefined;
    const parar = () => window.clearInterval(temporizador);
    const arrancar = () => {
      parar();
      if (document.visibilityState === "visible") {
        temporizador = window.setInterval(refrescar, INTERVALO_MS);
      }
    };
    const alCambiarVisibilidad = () => {
      if (document.visibilityState === "visible") {
        void refrescar();
        arrancar();
      } else {
        parar();
      }
    };

    // Al montar (o volver a esta pantalla) se lee enseguida, salvo que los
    // datos iniciales del servidor correspondan ya a esta URL.
    if (urlCargada.current !== url) setCargando(true);
    const t = window.setTimeout(refrescar, urlCargada.current === url ? 1_000 : 0);
    arrancar();
    document.addEventListener("visibilitychange", alCambiarVisibilidad);
    window.addEventListener("online", refrescar);
    return () => {
      window.clearTimeout(t);
      parar();
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
      window.removeEventListener("online", refrescar);
    };
  }, [url, refrescar]);

  const mutar = useCallback(
    async (optimista: (d: T) => T, peticion: () => Promise<Response>) => {
      generacion.current++;
      pendientes.current++;
      setDatos(optimista);
      try {
        const res = await peticion();
        if (res.status === 401) {
          router.replace("/pin");
          return;
        }
        if (!res.ok) throw new Error(String(res.status));
        setError(null);
      } catch {
        setError("No se ha podido guardar. Revisa la conexión.");
      } finally {
        pendientes.current--;
      }
      if (pendientes.current === 0) await refrescar();
    },
    [refrescar, router],
  );

  return { datos, mutar, refrescar, error, cargando };
}

export function enviarJson(url: string, metodo: "PATCH" | "POST", cuerpo: unknown) {
  return fetch(url, {
    method: metodo,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
}
