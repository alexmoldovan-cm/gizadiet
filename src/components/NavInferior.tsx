"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { IconoAjustes, IconoCompra, IconoHistorial, IconoInicio } from "./iconos";

const ENLACES = [
  { href: "/", etiqueta: "Inicio", Icono: IconoInicio, activo: (p: string) => p === "/" },
  { href: "/compra", etiqueta: "Compra", Icono: IconoCompra, activo: (p: string) => p.startsWith("/compra") },
  {
    href: "/historial",
    etiqueta: "Historial",
    Icono: IconoHistorial,
    activo: (p: string) => p.startsWith("/historial") || p.startsWith("/menu"),
  },
  { href: "/ajustes", etiqueta: "Ajustes", Icono: IconoAjustes, activo: (p: string) => p.startsWith("/ajustes") },
];

export function NavInferior() {
  const pathname = usePathname();
  return <Barra pathname={pathname} />;
}

/** Versión sin ruta activa, para el estado de carga. */
export function Barra({ pathname }: { pathname?: string }) {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-borde bg-superficie pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-3xl grid-cols-4">
        {ENLACES.map(({ href, etiqueta, Icono, activo }) => {
          const actual = pathname ? activo(pathname) : false;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={actual ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-sm font-semibold ${
                  actual ? "text-acento-fuerte" : "text-texto-suave hover:text-texto"
                }`}
              >
                <Icono />
                {etiqueta}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
