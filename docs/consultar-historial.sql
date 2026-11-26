-- =============================================================================
-- CONTRATO: leer el historial antes de generar un menú nuevo
-- =============================================================================
-- La tarea programada lanza estas dos consultas para:
--   · no repetir platos recientes (compara por nombre_normalizado),
--   · variar la proteína y las verduras,
--   · evitar lo que NO_LE_GUSTO (y leer la nota: a veces explica el motivo),
--   · recuperar de vez en cuando algún favorito.
--
-- "Hoy" se calcula en hora de Madrid, no en UTC.
-- =============================================================================

-- 1) Recetas de los últimos 90 días (de la más reciente a la más antigua).
SELECT
  m.fecha,
  m.dia_semana,
  r.tipo,                    -- COMIDA_TERMO | CENA
  r.nombre,
  r.nombre_normalizado,
  r.proteina_principal,
  r.verduras,
  (r.pasos_robot IS NOT NULL) AS con_robot,
  r.valoracion,              -- LE_GUSTO | NO_LE_GUSTO | NULL (sin valorar)
  r.favorita,
  r.nota
FROM recetas r
JOIN menus m ON m.id = r.menu_id
WHERE m.fecha >= (now() AT TIME ZONE 'Europe/Madrid')::date - 90
ORDER BY m.fecha DESC, r.tipo;

-- 2) Favoritas de cualquier fecha (una fila por plato, con la última vez que se hizo).
SELECT DISTINCT ON (r.nombre_normalizado)
  r.nombre,
  r.tipo,
  r.proteina_principal,
  r.verduras,
  r.nota,
  m.fecha AS ultima_vez
FROM recetas r
JOIN menus m ON m.id = r.menu_id
WHERE r.favorita
ORDER BY r.nombre_normalizado, m.fecha DESC;
