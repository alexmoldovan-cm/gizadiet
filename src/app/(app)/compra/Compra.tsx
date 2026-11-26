"use client";

import { useMemo, useState } from "react";

import { AvisoError } from "@/components/Cargando";
import { construirLista, type ProductoLista } from "@/lib/compra";
import { diaCorto, fechaLarga } from "@/lib/fechas";
import { ETIQUETA_CATEGORIA, type DatosCompra, type Estado, type RangoCompra } from "@/lib/tipos";
import { enviarJson, useSincronizado } from "@/lib/useSincronizado";

export function Compra({ inicial }: { inicial: DatosCompra }) {
  const [rango, setRango] = useState<RangoCompra>(inicial.rango);
  const [pestana, setPestana] = useState<"revisar" | "comprar">("revisar");
  const { datos, mutar, error, cargando } = useSincronizado<DatosCompra>(
    `/api/compra?rango=${rango}`,
    inicial,
  );

  const actual = datos.rango === rango;
  const lista = useMemo(() => construirLista(datos.items, datos.despensa), [datos.items, datos.despensa]);
  const variosDias = datos.desde !== datos.hasta;

  function marcar(producto: ProductoLista, estado: Estado) {
    const ids = new Set(producto.ids);
    void mutar(
      (d) => ({ ...d, items: d.items.map((i) => (ids.has(i.id) ? { ...i, estado } : i)) }),
      () => enviarJson("/api/compra", "PATCH", { ids: producto.ids, estado }),
    );
  }

  return (
    <>
      <AvisoError mensaje={error} />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">Compra</h1>
          <p className="text-texto-suave">
            {variosDias
              ? `Del ${fechaLarga(datos.desde)} al ${fechaLarga(datos.hasta)}`
              : `Para ${fechaLarga(datos.desde)}`}
          </p>
        </div>
        <div role="group" aria-label="Rango" className="segmentado">
          <button type="button" aria-pressed={rango === "manana"} onClick={() => setRango("manana")}>
            Mañana
          </button>
          <button type="button" aria-pressed={rango === "semana"} onClick={() => setRango("semana")}>
            Esta semana
          </button>
        </div>
      </div>

      <div role="tablist" aria-label="Lista" className="segmentado mb-6 w-full sm:w-auto">
        <button
          type="button"
          role="tab"
          id="pestana-revisar"
          aria-selected={pestana === "revisar"}
          aria-controls="panel-compra"
          className="flex-1 sm:flex-none"
          onClick={() => setPestana("revisar")}
        >
          Revisar
        </button>
        <button
          type="button"
          role="tab"
          id="pestana-comprar"
          aria-selected={pestana === "comprar"}
          aria-controls="panel-compra"
          className="flex-1 sm:flex-none"
          onClick={() => setPestana("comprar")}
        >
          Para comprar{lista.pendientes > 0 ? ` (${lista.pendientes})` : ""}
        </button>
      </div>

      <div role="tabpanel" id="panel-compra" aria-labelledby={`pestana-${pestana}`} aria-busy={!actual || cargando}>
        {!actual ? (
          <p role="status" className="py-12 text-center text-texto-suave">
            Cargando…
          </p>
        ) : datos.items.length === 0 ? (
          <div className="tarjeta px-6 py-12 text-center">
            <p className="text-xl font-semibold">Aún no hay lista para estas fechas.</p>
            <p className="mt-2 text-texto-suave">
              El menú de mañana suele llegar sobre las 19:30, con su lista de la compra.
            </p>
          </div>
        ) : pestana === "revisar" ? (
          <Revisar lista={lista} variosDias={variosDias} onMarcar={marcar} />
        ) : (
          <ParaComprar lista={lista} variosDias={variosDias} onMarcar={marcar} />
        )}
      </div>
    </>
  );
}

type PropsLista = {
  lista: ReturnType<typeof construirLista>;
  variosDias: boolean;
  onMarcar: (p: ProductoLista, e: Estado) => void;
};

function Cantidad({ producto, variosDias }: { producto: ProductoLista; variosDias: boolean }) {
  const partes = producto.cantidades
    .filter((c) => c.cantidad)
    .map((c) => (variosDias ? `${c.cantidad} (${diaCorto(c.fecha)})` : c.cantidad));
  if (partes.length === 0) return null;
  return <span className="block text-sm text-texto-suave">{partes.join(" + ")}</span>;
}

function Revisar({ lista, variosDias, onMarcar }: PropsLista) {
  return (
    <div className="space-y-8">
      {lista.preguntas.length > 0 && (
        <section aria-labelledby="titulo-despensa" className="rounded-2xl border-2 border-aviso-borde bg-aviso p-5">
          <h2 id="titulo-despensa" className="mb-1 text-xl font-bold text-aviso-texto">
            Revisa la despensa
          </h2>
          <p className="mb-4 text-aviso-texto">Lo solemos tener en casa. ¿Queda suficiente?</p>
          <ul className="space-y-3">
            {lista.preguntas.map((p) => (
              <li key={p.clave} className="tarjeta flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-semibold">¿Sigues teniendo {p.despensa}?</p>
                  {p.despensa && p.despensa.toLowerCase() !== p.nombre.toLowerCase() && (
                    <span className="block text-sm text-texto-suave">En la receta: {p.nombre}</span>
                  )}
                  <Cantidad producto={p} variosDias={variosDias} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="boton" onClick={() => onMarcar(p, "EN_CASA")}>
                    Sí, en casa
                  </button>
                  <button type="button" className="boton boton-primario" onClick={() => onMarcar(p, "COMPRAR")}>
                    Añadir a la compra
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {lista.revisar.map((grupo) => (
        <section key={grupo.categoria} aria-labelledby={`grupo-${grupo.categoria}`}>
          <h2 id={`grupo-${grupo.categoria}`} className="mb-3 text-xl font-semibold">
            {ETIQUETA_CATEGORIA[grupo.categoria]}
          </h2>
          <ul className="tarjeta divide-y divide-borde">
            {grupo.productos.map((p) => {
              const enCasa = p.estado === "EN_CASA";
              const comprar = p.estado === "COMPRAR" || p.estado === "COMPRADO";
              return (
                <li key={p.clave} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <span className="font-medium">{p.nombre}</span>
                    {p.estado === "COMPRADO" && <span className="ml-2 text-sm text-acento-fuerte">· comprado</span>}
                    <Cantidad producto={p} variosDias={variosDias} />
                  </div>
                  <div className="flex gap-2" role="group" aria-label={`¿Qué hacemos con ${p.nombre}?`}>
                    <button
                      type="button"
                      className="boton min-w-32"
                      aria-pressed={enCasa}
                      onClick={() => onMarcar(p, enCasa ? "SIN_REVISAR" : "EN_CASA")}
                    >
                      <span aria-hidden="true">✓</span> En casa
                    </button>
                    <button
                      type="button"
                      className="boton min-w-32"
                      aria-pressed={comprar}
                      onClick={() => onMarcar(p, comprar ? "SIN_REVISAR" : "COMPRAR")}
                    >
                      <span aria-hidden="true">🛒</span> Comprar
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function ParaComprar({ lista, variosDias, onMarcar }: PropsLista) {
  if (lista.paraComprar.length === 0) {
    return (
      <div className="tarjeta px-6 py-12 text-center">
        <p className="text-xl font-semibold">No hay nada marcado para comprar.</p>
        <p className="mt-2 text-texto-suave">Marca productos con «Comprar» en la pestaña Revisar.</p>
      </div>
    );
  }
  return (
    <div className="space-y-8">
      {lista.paraComprar.map((grupo) => (
        <section key={grupo.categoria} aria-labelledby={`comprar-${grupo.categoria}`}>
          <h2 id={`comprar-${grupo.categoria}`} className="mb-3 text-xl font-semibold">
            {ETIQUETA_CATEGORIA[grupo.categoria]}
          </h2>
          <ul className="tarjeta divide-y divide-borde">
            {grupo.productos.map((p) => {
              const comprado = p.estado === "COMPRADO";
              return (
                <li key={p.clave}>
                  <button
                    type="button"
                    aria-pressed={comprado}
                    onClick={() => onMarcar(p, comprado ? "COMPRAR" : "COMPRADO")}
                    className="flex min-h-14 w-full items-center gap-4 px-4 py-3 text-left"
                  >
                    <span
                      aria-hidden="true"
                      className={`flex size-7 shrink-0 items-center justify-center rounded-lg border-2 ${
                        comprado ? "border-acento bg-acento text-acento-texto" : "border-borde"
                      }`}
                    >
                      {comprado ? "✓" : ""}
                    </span>
                    <span className={comprado ? "text-texto-suave line-through" : "font-medium"}>
                      {p.nombre}
                      <Cantidad producto={p} variosDias={variosDias} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
