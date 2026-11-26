import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Cargando } from "@/components/Cargando";
import { despensaSinConfigurar, obtenerInicio } from "@/lib/datos";

import { Inicio } from "./Inicio";

export default function PaginaInicio() {
  return (
    <Suspense fallback={<Cargando texto="Cargando el menú…" />}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  if (await despensaSinConfigurar()) redirect("/bienvenida");
  return <Inicio inicial={await obtenerInicio()} />;
}
