-- CreateTable
CREATE TABLE "menus" (
    "id" SERIAL NOT NULL,
    "fecha" DATE NOT NULL,
    "dia_semana" TEXT NOT NULL DEFAULT '',
    "preparar_noche_anterior" TEXT,
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "menus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recetas" (
    "id" SERIAL NOT NULL,
    "menu_id" INTEGER NOT NULL,
    "tipo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "nombre_normalizado" TEXT NOT NULL DEFAULT '',
    "tiempo_min" INTEGER NOT NULL,
    "proteina_principal" TEXT NOT NULL,
    "verduras" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "ingredientes" JSONB NOT NULL,
    "pasos" JSONB NOT NULL,
    "consejo_termo" TEXT,
    "seguridad" TEXT,
    "por_que_es_completa" TEXT,
    "valoracion" TEXT,
    "favorita" BOOLEAN NOT NULL DEFAULT false,
    "nota" TEXT,
    "valorada_en" TIMESTAMPTZ(6),
    "creada_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recetas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "items_compra" (
    "id" SERIAL NOT NULL,
    "menu_id" INTEGER NOT NULL,
    "nombre" TEXT NOT NULL,
    "nombre_normalizado" TEXT NOT NULL DEFAULT '',
    "cantidad" TEXT,
    "categoria" TEXT NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'SIN_REVISAR',
    "actualizado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "items_compra_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "despensa" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "nombre_normalizado" TEXT NOT NULL DEFAULT '',
    "categoria" TEXT NOT NULL DEFAULT 'DESPENSA',
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "despensa_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "menus_fecha_key" ON "menus"("fecha");

-- CreateIndex
CREATE INDEX "recetas_nombre_normalizado_idx" ON "recetas"("nombre_normalizado");

-- CreateIndex
CREATE UNIQUE INDEX "recetas_menu_id_tipo_key" ON "recetas"("menu_id", "tipo");

-- CreateIndex
CREATE INDEX "items_compra_menu_id_idx" ON "items_compra"("menu_id");

-- CreateIndex
CREATE UNIQUE INDEX "despensa_nombre_normalizado_key" ON "despensa"("nombre_normalizado");

-- AddForeignKey
ALTER TABLE "recetas" ADD CONSTRAINT "recetas_menu_id_fkey" FOREIGN KEY ("menu_id") REFERENCES "menus"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "items_compra" ADD CONSTRAINT "items_compra_menu_id_fkey" FOREIGN KEY ("menu_id") REFERENCES "menus"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- =============================================================================
-- Parte escrita a mano (Prisma no modela CHECKs ni triggers).
-- =============================================================================

-- Quitar tildes al normalizar nombres.
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Minúsculas, sin tildes, sin espacios repetidos. "  Crema de Calabacín " -> "crema de calabacin"
CREATE OR REPLACE FUNCTION normalizar_texto(t TEXT) RETURNS TEXT
LANGUAGE sql STABLE AS $$
  SELECT lower(public.unaccent(btrim(regexp_replace(coalesce(t, ''), '\s+', ' ', 'g'))))
$$;

-- ---------------------------------------------------------------- valores fijos
ALTER TABLE "recetas" ADD CONSTRAINT "recetas_tipo_check"
  CHECK (tipo IN ('COMIDA_TERMO', 'CENA'));
ALTER TABLE "recetas" ADD CONSTRAINT "recetas_valoracion_check"
  CHECK (valoracion IS NULL OR valoracion IN ('LE_GUSTO', 'NO_LE_GUSTO'));
ALTER TABLE "recetas" ADD CONSTRAINT "recetas_ingredientes_check"
  CHECK (jsonb_typeof(ingredientes) = 'array');
ALTER TABLE "recetas" ADD CONSTRAINT "recetas_pasos_check"
  CHECK (jsonb_typeof(pasos) = 'array');
ALTER TABLE "recetas" ADD CONSTRAINT "recetas_tiempo_min_check"
  CHECK (tiempo_min >= 0);

ALTER TABLE "items_compra" ADD CONSTRAINT "items_compra_categoria_check"
  CHECK (categoria IN ('FRUTA_VERDURA', 'CARNE_PESCADO', 'LACTEOS_HUEVOS', 'DESPENSA', 'OTROS'));
ALTER TABLE "items_compra" ADD CONSTRAINT "items_compra_estado_check"
  CHECK (estado IN ('SIN_REVISAR', 'EN_CASA', 'COMPRAR', 'COMPRADO'));

ALTER TABLE "despensa" ADD CONSTRAINT "despensa_categoria_check"
  CHECK (categoria IN ('FRUTA_VERDURA', 'CARNE_PESCADO', 'LACTEOS_HUEVOS', 'DESPENSA', 'OTROS'));

-- ---------------------------------------------------------------- triggers
-- menus: dia_semana se deriva siempre de fecha.
CREATE OR REPLACE FUNCTION menus_derivar() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.dia_semana := (ARRAY['lunes','martes','miércoles','jueves','viernes','sábado','domingo'])
                    [extract(isodow FROM NEW.fecha)::int];
  RETURN NEW;
END $$;

CREATE TRIGGER menus_derivar_trg
  BEFORE INSERT OR UPDATE OF fecha ON "menus"
  FOR EACH ROW EXECUTE FUNCTION menus_derivar();

-- recetas / items_compra / despensa: nombre_normalizado se deriva siempre de nombre.
CREATE OR REPLACE FUNCTION normalizar_nombre() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.nombre_normalizado := normalizar_texto(NEW.nombre);
  RETURN NEW;
END $$;

CREATE TRIGGER despensa_normalizar_trg
  BEFORE INSERT OR UPDATE OF nombre ON "despensa"
  FOR EACH ROW EXECUTE FUNCTION normalizar_nombre();

CREATE TRIGGER items_compra_normalizar_trg
  BEFORE INSERT OR UPDATE OF nombre ON "items_compra"
  FOR EACH ROW EXECUTE FUNCTION normalizar_nombre();

-- recetas: además, verduras nunca queda en NULL.
CREATE OR REPLACE FUNCTION recetas_derivar() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.nombre_normalizado := normalizar_texto(NEW.nombre);
  NEW.verduras := coalesce(NEW.verduras, '{}');
  RETURN NEW;
END $$;

CREATE TRIGGER recetas_derivar_trg
  BEFORE INSERT OR UPDATE OF nombre, verduras ON "recetas"
  FOR EACH ROW EXECUTE FUNCTION recetas_derivar();
