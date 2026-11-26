// Temporizadores del modo cocina: lógica pura (reducer), sin efectos.
//
// Se guardan como "hora de fin" mientras corren, no como cuenta atrás por
// ticks: así no se desfasan aunque el navegador ralentice la pestaña.

export type EstadoTemporizador = "listo" | "corriendo" | "pausado" | "terminado";

export type Temporizador = {
  id: string;
  etiqueta: string;
  /** Paso al que pertenece (null = temporizador libre). */
  paso: number | null;
  /** Versión de la receta del paso: a mano o con el robot. */
  modo?: "mano" | "robot";
  duracionMs: number;
  /** Tiempo restante cuando NO está corriendo. */
  restanteMs: number;
  /** Momento (ms epoch) en que termina, solo cuando está corriendo. */
  finEn: number | null;
  estado: EstadoTemporizador;
};

export type Accion =
  | {
      tipo: "crear";
      id: string;
      etiqueta: string;
      paso: number | null;
      modo?: "mano" | "robot";
      minutos: number;
      ahora: number;
      iniciar?: boolean;
    }
  | { tipo: "iniciar"; id: string; ahora: number }
  | { tipo: "pausar"; id: string; ahora: number }
  | { tipo: "reiniciar"; id: string }
  | { tipo: "ajustar"; id: string; minutos: number; ahora: number }
  | { tipo: "quitar"; id: string }
  | { tipo: "comprobar"; ahora: number };

const MIN = 60_000;

export function restante(t: Temporizador, ahora: number): number {
  if (t.estado === "corriendo" && t.finEn !== null) return Math.max(0, t.finEn - ahora);
  return t.restanteMs;
}

export function formatear(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mmss = `${String(m).padStart(h ? 2 : 1, "0")}:${String(s).padStart(2, "0")}`;
  return h ? `${h}:${mmss}` : mmss;
}

function cambiar(lista: Temporizador[], id: string, f: (t: Temporizador) => Temporizador) {
  return lista.map((t) => (t.id === id ? f(t) : t));
}

export function reducir(lista: Temporizador[], a: Accion): Temporizador[] {
  switch (a.tipo) {
    case "crear": {
      const ms = Math.max(1, a.minutos) * MIN;
      const t: Temporizador = {
        id: a.id,
        etiqueta: a.etiqueta,
        paso: a.paso,
        modo: a.modo,
        duracionMs: ms,
        restanteMs: ms,
        finEn: a.iniciar ? a.ahora + ms : null,
        estado: a.iniciar ? "corriendo" : "listo",
      };
      return [...lista, t];
    }
    case "iniciar":
      return cambiar(lista, a.id, (t) =>
        t.estado === "corriendo" || t.restanteMs <= 0
          ? t
          : { ...t, estado: "corriendo", finEn: a.ahora + t.restanteMs },
      );
    case "pausar":
      return cambiar(lista, a.id, (t) =>
        t.estado !== "corriendo" ? t : { ...t, estado: "pausado", restanteMs: restante(t, a.ahora), finEn: null },
      );
    case "reiniciar":
      return cambiar(lista, a.id, (t) => ({ ...t, estado: "listo", restanteMs: t.duracionMs, finEn: null }));
    case "ajustar":
      return cambiar(lista, a.id, (t) => {
        const delta = a.minutos * MIN;
        if (t.estado === "corriendo" && t.finEn !== null) {
          const nuevoRestante = Math.max(0, t.finEn - a.ahora + delta);
          return { ...t, finEn: a.ahora + nuevoRestante, duracionMs: Math.max(MIN, t.duracionMs + delta) };
        }
        const base = t.estado === "terminado" ? 0 : t.restanteMs;
        const nuevoRestante = Math.max(0, base + delta);
        return {
          ...t,
          restanteMs: nuevoRestante,
          duracionMs: Math.max(MIN, t.duracionMs + delta),
          estado: t.estado === "terminado" ? (nuevoRestante > 0 ? "pausado" : "terminado") : t.estado,
        };
      });
    case "quitar":
      return lista.filter((t) => t.id !== a.id);
    case "comprobar": {
      let hay = false;
      const sig = lista.map((t) => {
        if (t.estado === "corriendo" && t.finEn !== null && t.finEn <= a.ahora) {
          hay = true;
          return { ...t, estado: "terminado" as const, restanteMs: 0, finEn: null };
        }
        return t;
      });
      return hay ? sig : lista;
    }
  }
}
