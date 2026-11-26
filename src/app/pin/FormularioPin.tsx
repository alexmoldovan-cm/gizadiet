export function FormularioPin({ volver, error }: { volver: string; error: boolean }) {
  return (
    <form action="/pin/entrar" method="post" className="space-y-4">
      <input type="hidden" name="volver" value={volver} />
      <div>
        <label htmlFor="pin" className="mb-1 block font-semibold">
          PIN
        </label>
        <input
          id="pin"
          name="pin"
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          required
          autoFocus
          aria-invalid={error || undefined}
          aria-describedby={error ? "error-pin" : undefined}
          className="campo text-2xl tracking-[0.4em]"
        />
      </div>
      <p id="error-pin" role="alert" className="min-h-7 font-semibold text-negativo">
        {error ? "PIN incorrecto" : ""}
      </p>
      <button type="submit" className="boton boton-primario boton-grande w-full">
        Entrar
      </button>
    </form>
  );
}
