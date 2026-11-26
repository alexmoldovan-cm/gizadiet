import Link from "next/link";

export default function NoEncontrado() {
  return (
    <main className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-3xl font-bold">No hemos encontrado esta página</h1>
      <p className="mt-3 text-texto-suave">Puede que ese menú o esa receta no existan.</p>
      <Link href="/" className="boton boton-primario mt-8">
        Volver al inicio
      </Link>
    </main>
  );
}
