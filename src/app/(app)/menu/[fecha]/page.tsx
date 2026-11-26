import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Cargando } from "@/components/Cargando";
import { obtenerMenu } from "@/lib/datos";
import { esFechaValida } from "@/lib/fechas";

import { DiaHistorial } from "./DiaHistorial";

export const metadata = { title: "Menú del día" };

export default function PaginaMenu({ params }: PageProps<"/menu/[fecha]">) {
  return (
    <Suspense fallback={<Cargando texto="Cargando el menú…" />}>
      <Contenido params={params} />
    </Suspense>
  );
}

async function Contenido({ params }: { params: PageProps<"/menu/[fecha]">["params"] }) {
  const { fecha } = await params;
  if (!esFechaValida(fecha)) notFound();
  const menu = await obtenerMenu(fecha);
  if (!menu) notFound();
  return <DiaHistorial inicial={menu} />;
}
