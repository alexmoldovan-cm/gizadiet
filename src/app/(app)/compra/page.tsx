import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Cargando } from "@/components/Cargando";
import { despensaSinConfigurar, obtenerCompra } from "@/lib/datos";

import { Compra } from "./Compra";

export const metadata = { title: "Compra" };

export default function PaginaCompra() {
  return (
    <Suspense fallback={<Cargando texto="Cargando la lista…" />}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  if (await despensaSinConfigurar()) redirect("/bienvenida");
  return <Compra inicial={await obtenerCompra("manana")} />;
}
