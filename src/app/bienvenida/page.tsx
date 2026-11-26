import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Marca } from "@/components/Logo";

import { Cargando } from "@/components/Cargando";
import { despensaSinConfigurar } from "@/lib/datos";

import { PrimerUso } from "./PrimerUso";

export const metadata = { title: "¿Qué tenéis siempre en casa?" };

export default function PaginaBienvenida() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <p className="mb-6">
        <Marca />
      </p>
      <h1 className="text-3xl font-bold sm:text-4xl">¿Qué tenéis siempre en casa?</h1>
      <p className="mt-3 mb-8 text-lg text-texto-suave">
        Marca lo básico de vuestra despensa. Cuando aparezca en una receta, la lista de la compra os preguntará
        «¿Sigues teniendo…?» en lugar de mandarlo directamente a comprar. Podéis cambiarlo cuando queráis desde
        Ajustes.
      </p>
      <Suspense fallback={<Cargando />}>
        <Contenido />
      </Suspense>
    </main>
  );
}

async function Contenido() {
  if (!(await despensaSinConfigurar())) redirect("/");
  return <PrimerUso />;
}
