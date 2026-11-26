import { Suspense } from "react";

import { Marca } from "@/components/Logo";

import { FormularioPin } from "./FormularioPin";

export const metadata = { title: "Entrar" };

export default function PaginaPin({ searchParams }: PageProps<"/pin">) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
      <p className="mb-6">
        <Marca />
      </p>
      <h1 className="mb-2 text-3xl font-bold">Introduce el PIN familiar</h1>
      <p className="mb-8 text-texto-suave">Solo hace falta una vez: esta tablet lo recordará 90 días.</p>
      <Suspense fallback={<FormularioPin volver="/" error={false} />}>
        <ConDestino searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ConDestino({ searchParams }: { searchParams: PageProps<"/pin">["searchParams"] }) {
  const { volver, error } = await searchParams;
  return <FormularioPin volver={typeof volver === "string" ? volver : "/"} error={error === "1"} />;
}
