"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useState } from "react";

import { AvisoError } from "@/components/Cargando";
import { EtiquetaTipo } from "@/components/RecetaTarjeta";
import { fechaLarga, lunesDeSemana, tituloSemana } from "@/lib/fechas";
import { filtrosAParams } from "@/lib/filtros";
import type { DatosHistorial, FiltrosHistorial, ResumenMenu, TipoReceta, Valoracion } from "@/lib/tipos";
import { useSincronizado } from "@/lib/useSincronizado";

export function Historial({ inicial }: { inicial: DatosHistorial }) {
  const [texto, setTexto] = useState("");
  const [q, setQ] = useState("");
  const [tipo, setTipo] = useState<TipoReceta | "">("");
  const [proteina, setProteina] = useState("");
  const [favoritas, setFavoritas] = useState(false);
  const [valoracion, setValoracion] = useState<Valoracion | "">("");

  // Espera a que se deje de escribir antes de buscar.
  useEffect(() => {
    const t = window.setTimeout(() => setQ(texto.trim()), 350);
    return () => window.clearTimeout(t);
  }, [texto]);

  const filtros: FiltrosHistorial = {
    q: q || undefined,
    tipo: tipo || undefined,
    proteina: proteina || undefined,
    favoritas: favoritas || undefined,
    valoracion: valoracion || undefined,
  };
  const params = filtrosAParams(filtros).toString();
  const { datos, error } = useSincronizado<DatosHistorial>(
    `/api/historial${params ? `?${params}` : ""}`,
    inicial,
  );
  const menus = useDeferredValue(datos.menus);
  const hayFiltros = params !== "";

  const semanas: { lunes: string; menus: ResumenMenu[] }[] = [];
  for (const m of menus) {
    const lunes = lunesDeSemana(m.fecha);
    const ultima = semanas.at(-1);
    if (ultima?.lunes === lunes) ultima.menus.push(m);
    else semanas.push({ lunes, menus: [m] });
  }

  return (
    <>
      <AvisoError mensaje={error} />
      <h1 className="mb-6 text-3xl font-bold sm:text-4xl">Historial</h1>

      <form role="search" className="tarjeta mb-8 space-y-4 p-4 sm:p-5" onSubmit={(e) => e.preventDefault()}>
        <div>
          <label htmlFor="buscar" className="mb-1 block font-semibold">
            Buscar plato o ingrediente
          </label>
          <input
            id="buscar"
            type="search"
            className="campo"
            placeholder="lentejas, merluza, calabaza…"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            autoComplete="off"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="f-tipo" className="mb-1 block text-sm font-semibold text-texto-suave">
              Tipo
            </label>
            <select id="f-tipo" className="campo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoReceta | "")}>
              <option value="">Comida y cena</option>
              <option value="COMIDA_TERMO">Comida · termo</option>
              <option value="CENA">Cena ligera</option>
            </select>
          </div>
          <div>
            <label htmlFor="f-proteina" className="mb-1 block text-sm font-semibold text-texto-suave">
              Proteína
            </label>
            <select id="f-proteina" className="campo" value={proteina} onChange={(e) => setProteina(e.target.value)}>
              <option value="">Todas</option>
              {datos.proteinas.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f-valoracion" className="mb-1 block text-sm font-semibold text-texto-suave">
              Valoración
            </label>
            <select
              id="f-valoracion"
              className="campo"
              value={valoracion}
              onChange={(e) => setValoracion(e.target.value as Valoracion | "")}
            >
              <option value="">Todas</option>
              <option value="LE_GUSTO">Le gustó</option>
              <option value="NO_LE_GUSTO">No le gustó</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="button"
              className="boton w-full"
              aria-pressed={favoritas}
              onClick={() => setFavoritas(!favoritas)}
            >
              <span aria-hidden="true">{favoritas ? "⭐" : "☆"}</span> Solo favoritas
            </button>
          </div>
        </div>
      </form>

      <p role="status" className="sr-only">
        {menus.length} {menus.length === 1 ? "día encontrado" : "días encontrados"}
      </p>

      {semanas.length === 0 ? (
        <div className="tarjeta px-6 py-12 text-center">
          <p className="text-xl font-semibold">
            {hayFiltros ? "No hay recetas con esos filtros." : "Todavía no hay menús guardados."}
          </p>
        </div>
      ) : (
        <div className="space-y-10">
          {semanas.map((s) => (
            <section key={s.lunes} aria-labelledby={`semana-${s.lunes}`}>
              <h2 id={`semana-${s.lunes}`} className="mb-3 text-lg font-semibold text-texto-suave">
                {tituloSemana(s.lunes)}
              </h2>
              <ul className="space-y-3">
                {s.menus.map((m) => (
                  <li key={m.fecha}>
                    <Link
                      href={`/menu/${m.fecha}`}
                      className="tarjeta block p-4 hover:border-acento sm:p-5"
                    >
                      <span className="block font-semibold first-letter:uppercase">{fechaLarga(m.fecha)}</span>
                      <span className="mt-2 grid gap-2 sm:grid-cols-2">
                        {m.recetas.map((r) => (
                          <span key={r.id} className="block">
                            <EtiquetaTipo tipo={r.tipo} />
                            <span className="mt-1 block">
                              {r.nombre}
                              {r.favorita && (
                                <span className="ml-1" role="img" aria-label="favorita">
                                  ⭐
                                </span>
                              )}
                              {r.valoracion === "LE_GUSTO" && (
                                <span className="ml-1" role="img" aria-label="le gustó">
                                  👍
                                </span>
                              )}
                              {r.valoracion === "NO_LE_GUSTO" && (
                                <span className="ml-1" role="img" aria-label="no le gustó">
                                  👎
                                </span>
                              )}
                            </span>
                          </span>
                        ))}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
