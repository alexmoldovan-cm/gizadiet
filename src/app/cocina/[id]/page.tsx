import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Cargando } from "@/components/Cargando";
import { obtenerReceta } from "@/lib/datos";

import { ModoCocina } from "./ModoCocina";

export const metadata = { title: "Modo cocina" };

export default function PaginaCocina({ params, searchParams }: PageProps<"/cocina/[id]">) {
  return (
    <Suspense fallback={<Cargando texto="Preparando el modo cocina…" />}>
      <Contenido params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenido({
  params,
  searchParams,
}: {
  params: PageProps<"/cocina/[id]">["params"];
  searchParams: PageProps<"/cocina/[id]">["searchParams"];
}) {
  const [{ id: idTexto }, { modo }] = await Promise.all([params, searchParams]);
  const id = Number(idTexto);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const receta = await obtenerReceta(id);
  if (!receta) notFound();
  const modoInicial = modo === "robot" ? "robot" : "mano";
  // key: entrar con otro ?modo= empieza de cero (Next conserva el estado de la visita anterior).
  return <ModoCocina key={`${id}-${modoInicial}`} receta={receta} fecha={receta.fecha} modoInicial={modoInicial} />;
}
