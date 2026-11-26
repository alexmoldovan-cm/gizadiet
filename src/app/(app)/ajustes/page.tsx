import { Suspense } from "react";

import { Cargando } from "@/components/Cargando";
import { listarDespensa } from "@/lib/datos";

import { cerrarSesion } from "./acciones";
import { DespensaAjustes } from "./DespensaAjustes";
import { FormaCocinar } from "./FormaCocinar";

export const metadata = { title: "Ajustes" };

export default function PaginaAjustes() {
  return (
    <>
      <h1 className="mb-8 text-3xl font-bold sm:text-4xl">Ajustes</h1>

      <section aria-labelledby="titulo-despensa" className="tarjeta mb-8 p-5 sm:p-7">
        <h2 id="titulo-despensa" className="text-2xl font-bold">
          Mi despensa
        </h2>
        <p className="mt-1 mb-6 text-texto-suave">
          Lo que soléis tener siempre en casa. En la compra aparecerá como «¿Sigues teniendo…?».
        </p>
        <Suspense fallback={<Cargando />}>
          <Despensa />
        </Suspense>
      </section>

      <section aria-labelledby="titulo-cocinar" className="tarjeta mb-8 p-5 sm:p-7">
        <h2 id="titulo-cocinar" className="text-2xl font-bold">
          Forma de cocinar preferida
        </h2>
        <p className="mt-1 mb-4 text-texto-suave">
          Con el robot de cocina Beprochef Delicook o a mano. Se guarda en esta tablet.
        </p>
        <FormaCocinar />
      </section>

      <section aria-labelledby="titulo-sesion" className="tarjeta p-5 sm:p-7">
        <h2 id="titulo-sesion" className="text-2xl font-bold">
          Sesión
        </h2>
        <p className="mt-1 mb-4 text-texto-suave">
          Esta tablet recuerda el PIN durante 90 días. Al cerrar sesión lo volverá a pedir.
        </p>
        <form action={cerrarSesion}>
          <button type="submit" className="boton">
            Cerrar sesión
          </button>
        </form>
      </section>
    </>
  );
}

async function Despensa() {
  return <DespensaAjustes inicial={await listarDespensa()} />;
}
