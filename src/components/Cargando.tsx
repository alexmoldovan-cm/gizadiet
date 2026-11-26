export function Cargando({ texto = "Cargando…" }: { texto?: string }) {
  return (
    <p role="status" className="py-16 text-center text-texto-suave">
      {texto}
    </p>
  );
}

export function AvisoError({ mensaje }: { mensaje: string | null }) {
  return (
    <p role="status" aria-live="polite" className={mensaje ? "mb-4 rounded-xl bg-negativo-suave px-4 py-2 text-negativo" : "sr-only"}>
      {mensaje ?? ""}
    </p>
  );
}
