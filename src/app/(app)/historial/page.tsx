import { Suspense } from "react";

import { Cargando } from "@/components/Cargando";
import { obtenerHistorial } from "@/lib/datos";

import { Historial } from "./Historial";

export const metadata = { title: "Historial" };

export default function PaginaHistorial() {
  return (
    <Suspense fallback={<Cargando texto="Cargando el historial…" />}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  return <Historial inicial={await obtenerHistorial({})} />;
}
