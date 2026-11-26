/** Logo + nombre de la app (versión blanca del logo en modo oscuro). */
export function Marca({ tamano = 32 }: { tamano?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <picture>
        <source srcSet="/logo-blanco.svg" media="(prefers-color-scheme: dark)" />
        <img src="/logo.svg" alt="" width={tamano} height={tamano} style={{ height: tamano, width: tamano }} />
      </picture>
      <span className="font-marca text-xl font-extrabold text-marca">Menú de la peque</span>
    </span>
  );
}
