import Link from "next/link";
import { Suspense } from "react";

import { Marca } from "@/components/Logo";
import { Barra, NavInferior } from "@/components/NavInferior";

export default function LayoutApp({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">
        <Link href="/" aria-label="Menú de la peque, ir al inicio" className="inline-flex min-h-11 items-center">
          <Marca />
        </Link>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 pt-4 pb-32 sm:px-6">{children}</main>
      <Suspense fallback={<Barra />}>
        <NavInferior />
      </Suspense>
    </>
  );
}
