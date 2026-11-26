"use client";

import Link from "next/link";

import { AvisoError } from "@/components/Cargando";
import { IconoFlechaIzq } from "@/components/iconos";
import { MenuDia, aplicarCambio } from "@/components/MenuDia";
import type { CambioReceta } from "@/components/Valoracion";
import { fechaLarga } from "@/lib/fechas";
import type { Menu } from "@/lib/tipos";
import { enviarJson, useSincronizado } from "@/lib/useSincronizado";

export function DiaHistorial({ inicial }: { inicial: Menu }) {
  const { datos, mutar, error } = useSincronizado<{ menu: Menu | null }>(
    `/api/menu/${inicial.fecha}`,
    { menu: inicial },
  );
  const menu = datos.menu ?? inicial;

  function cambiarReceta(recetaId: number, cambio: CambioReceta) {
    void mutar(
      (d) => ({ menu: aplicarCambio(d.menu, recetaId, cambio) }),
      () => enviarJson(`/api/recetas/${recetaId}`, "PATCH", cambio),
    );
  }

  return (
    <>
      <Link href="/historial" className="boton mb-4 -ml-1 border-transparent bg-transparent">
        <IconoFlechaIzq className="size-5" /> Historial
      </Link>
      <AvisoError mensaje={error} />
      <h1 className="mb-1 text-3xl font-bold first-letter:uppercase sm:text-4xl">{fechaLarga(menu.fecha)}</h1>
      {menu.prepararNocheAnterior && (
        <p className="mb-6 text-texto-suave">
          <span className="font-semibold">La víspera:</span> {menu.prepararNocheAnterior}
        </p>
      )}
      <MenuDia menu={menu} onCambiarReceta={cambiarReceta} />
    </>
  );
}
