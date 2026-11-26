"use client";

import { diaIso } from "@/lib/fechas";
import type { Menu } from "@/lib/tipos";
import { useRaciones } from "@/lib/useRaciones";

import { RecetaTarjeta } from "./RecetaTarjeta";
import type { CambioReceta } from "./Valoracion";

export function InterruptorRaciones() {
  const [raciones, setRaciones] = useRaciones();
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <div role="group" aria-label="Raciones" className="segmentado">
        <button type="button" aria-pressed={raciones === "peque"} onClick={() => setRaciones("peque")}>
          Solo la peque
        </button>
        <button type="button" aria-pressed={raciones === "familia"} onClick={() => setRaciones("familia")}>
          Peque + 2 adultos
        </button>
      </div>
      <span className="text-sm text-texto-suave">Cantidades orientativas</span>
    </div>
  );
}

function NotaPostre({ fecha, esHoy }: { fecha: string; esHoy: boolean }) {
  const viernes = diaIso(fecha) === 5;
  return (
    <p className="text-sm text-texto-suave">
      Postre del mediodía: fruta o yogur.
      {viernes && (
        <strong className="ml-1 font-semibold text-texto">
          {esHoy ? "Hoy toca algo dulce." : "El viernes toca algo dulce."}
        </strong>
      )}
    </p>
  );
}

type Props = {
  menu: Menu;
  esHoy?: boolean;
  onCambiarReceta?: (recetaId: number, cambio: CambioReceta) => void;
};

/** Un día completo: raciones, nota del postre y las dos tarjetas. */
export function MenuDia({ menu, esHoy = false, onCambiarReceta }: Props) {
  const [raciones] = useRaciones();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <InterruptorRaciones />
        <NotaPostre fecha={menu.fecha} esHoy={esHoy} />
      </div>
      {menu.recetas.map((r) => (
        <RecetaTarjeta
          key={r.id}
          receta={r}
          raciones={raciones}
          onCambiar={onCambiarReceta ? (c) => onCambiarReceta(r.id, c) : undefined}
        />
      ))}
    </div>
  );
}

/** Aplica un cambio de valoración a un menú (para la actualización optimista). */
export function aplicarCambio(menu: Menu | null, recetaId: number, cambio: CambioReceta): Menu | null {
  if (!menu) return menu;
  return {
    ...menu,
    recetas: menu.recetas.map((r) => (r.id === recetaId ? { ...r, ...cambio } : r)),
  };
}
