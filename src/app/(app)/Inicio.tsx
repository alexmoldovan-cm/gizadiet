"use client";

import Link from "next/link";
import { useState } from "react";

import { AvisoError } from "@/components/Cargando";
import { MenuDia, aplicarCambio } from "@/components/MenuDia";
import type { CambioReceta } from "@/components/Valoracion";
import { fechaLarga } from "@/lib/fechas";
import type { DatosInicio } from "@/lib/tipos";
import { enviarJson, useSincronizado } from "@/lib/useSincronizado";

/** A partir de esta hora se muestra el aviso "Para dejar preparado esta noche". */
const HORA_TARDE = 15;

export function Inicio({ inicial }: { inicial: DatosInicio }) {
  const { datos, mutar, error } = useSincronizado<DatosInicio>("/api/inicio", inicial);
  const [pestana, setPestana] = useState<"hoy" | "manana">("hoy");

  const menu = pestana === "hoy" ? datos.menuHoy : datos.menuManana;
  const fecha = pestana === "hoy" ? datos.hoy : datos.manana;
  const preparar = datos.hora >= HORA_TARDE ? datos.menuManana?.prepararNocheAnterior : null;

  function cambiarReceta(recetaId: number, cambio: CambioReceta) {
    void mutar(
      (d) => ({
        ...d,
        menuHoy: aplicarCambio(d.menuHoy, recetaId, cambio),
        menuManana: aplicarCambio(d.menuManana, recetaId, cambio),
      }),
      () => enviarJson(`/api/recetas/${recetaId}`, "PATCH", cambio),
    );
  }

  return (
    <>
      <AvisoError mensaje={error} />

      {preparar && (
        <aside
          aria-labelledby="titulo-preparar"
          className="mb-6 rounded-2xl border-2 border-aviso-borde bg-aviso p-5 text-aviso-texto"
        >
          <h2 id="titulo-preparar" className="text-lg font-bold">
            Para dejar preparado esta noche
          </h2>
          <p className="mt-1">{preparar}</p>
        </aside>
      )}

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold capitalize sm:text-4xl">{pestana === "hoy" ? "Hoy" : "Mañana"}</h1>
          <p className="text-texto-suave">{fechaLarga(fecha)}</p>
        </div>
        <div role="tablist" aria-label="Día" className="segmentado">
          {(["hoy", "manana"] as const).map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              id={`pestana-${p}`}
              aria-selected={pestana === p}
              aria-controls="panel-dia"
              onClick={() => setPestana(p)}
            >
              {p === "hoy" ? "Hoy" : "Mañana"}
            </button>
          ))}
        </div>
      </div>

      <div role="tabpanel" id="panel-dia" aria-labelledby={`pestana-${pestana}`}>
        {menu ? (
          <MenuDia menu={menu} esHoy={pestana === "hoy"} onCambiarReceta={cambiarReceta} />
        ) : (
          <SinMenu pestana={pestana} ultimaFecha={datos.ultimaFecha} hoy={datos.hoy} />
        )}
      </div>
    </>
  );
}

function SinMenu({
  pestana,
  ultimaFecha,
  hoy,
}: {
  pestana: "hoy" | "manana";
  ultimaFecha: string | null;
  hoy: string;
}) {
  const ultimoEsHoy = ultimaFecha === hoy;
  return (
    <div className="tarjeta px-6 py-12 text-center">
      <p className="text-xl font-semibold">
        {pestana === "hoy" ? "Todavía no hay menú para hoy." : "El menú de mañana aún no ha llegado."}
      </p>
      <p className="mt-2 text-texto-suave">
        {pestana === "hoy"
          ? "No pasa nada: puedes repetir un menú anterior."
          : "Suele llegar sobre las 19:30. Esta pantalla se actualiza sola."}
      </p>
      {ultimaFecha && !(pestana === "manana" && ultimoEsHoy) && (
        <Link href={`/menu/${ultimaFecha}`} className="boton mt-6">
          Ver el último menú ({fechaLarga(ultimaFecha)})
        </Link>
      )}
    </div>
  );
}
