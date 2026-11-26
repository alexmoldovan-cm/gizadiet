-- =============================================================================
-- CONTRATO: insertar el menú de un día
-- =============================================================================
-- Lo usa la tarea programada cada tarde para guardar el menú del DÍA SIGUIENTE.
-- Los nombres de tablas y columnas son estables: no los cambies sin actualizar
-- también la app.
--
-- Cómo funciona
--   · Todo va en UNA sola sentencia (WITH … INSERT), dentro de una transacción:
--     o se guarda el menú completo o no se guarda nada.
--   · Es idempotente: si ya existe un menú para esa fecha, ON CONFLICT DO NOTHING
--     hace que el CTE "nuevo_menu" no devuelva filas y, por tanto, tampoco se
--     insertan recetas ni lista de la compra. Ejecutarlo dos veces no duplica.
--
-- Qué NO hace falta enviar (lo rellena la base de datos)
--   · menus.dia_semana            → se calcula a partir de fecha.
--   · *.nombre_normalizado        → minúsculas y sin tildes, a partir de nombre.
--   · ids, creado_en, creada_en, estado (SIN_REVISAR), valoracion, favorita…
--
-- Valores permitidos (hay CHECKs: un valor distinto hace fallar todo el INSERT)
--   recetas.tipo           'COMIDA_TERMO' | 'CENA'   (exactamente una de cada)
--   *.categoria            'FRUTA_VERDURA' | 'CARNE_PESCADO' | 'LACTEOS_HUEVOS'
--                          | 'DESPENSA' | 'OTROS'
--
-- Formato de los campos JSON (usa comillas $j$…$j$ para no escapar comillas)
--   ingredientes  [{ "nombre": text, "cantidad_peque": text,
--                    "cantidad_familia": text, "categoria": <categoria> }]
--                 · Cantidades ORIENTATIVAS y caseras ("un puñado", "medio vaso",
--                   "1 cucharada", "1 zanahoria pequeña"), nunca gramos exactos.
--                 · cantidad_peque = solo la niña; cantidad_familia = niña + 2 adultos.
--   pasos         [{ "texto": text, "minutos": int | null }]       ← versión A MANO
--                 · minutos solo si el paso tiene espera (cocer, hornear, reposar):
--                   la app ofrece un temporizador con esa duración.
--   pasos_robot   [{ "texto": text, "programa": text | null,
--                    "minutos": int | null, "temperatura": text | null }]
--                 ← versión con el robot Beprochef Delicook (olla programable de
--                   5 L, sin cuchillas). NULL si la receta no gana nada con el
--                   robot (p. ej. una tortilla francesa).
--                 · programa: uno de estos nombres exactos, o null si ese paso se
--                   hace fuera del robot (cortar, triturar, emplatar):
--                   Guisos, Sopas, Arroz, Pasta, Vapor, Recalentar, Mijoter,
--                   Horno, Fritos, Plancha, Postres, Yogur, Esterilizar, Fuego lento
--                 · minutos: tiempo orientativo del programa o del paso.
--                 · temperatura: solo si aplica, como texto ("160 °C"); si no, null.
--   robot_nota    Texto o NULL. Consejos del robot, p. ej. "Puedes dejarlo
--                 programado la noche anterior con inicio diferido" (solo si los
--                 ingredientes aguantan a temperatura ambiente; el robot tiene
--                 inicio diferido de hasta 24 h) o "Usa Recalentar justo antes de
--                 llenar el termo: el mantener caliente (~60 °C) no basta".
--
-- Lista de la compra (items_compra)
--   · Incluye TODOS los ingredientes de las dos recetas, también los básicos
--     (aceite, sal, ajo…). La app los cruza con la despensa de casa y pregunta
--     "¿Sigues teniendo…?" en vez de mandarlos directamente a comprar.
--   · Una fila por producto; si aparece en las dos recetas, súmalo en una sola
--     cantidad orientativa ("2 zanahorias").
-- =============================================================================

BEGIN;

WITH
-- 1) El menú del día. Si la fecha ya existe, no devuelve nada y todo lo demás se omite.
nuevo_menu AS (
  INSERT INTO menus (fecha, preparar_noche_anterior)
  VALUES (
    DATE '2026-11-30',                                   -- día PARA el que es el menú
    'Saca la merluza del congelador y pásala a la nevera. Deja los garbanzos de bote escurridos.'
                                                         -- o NULL si no hay nada que adelantar
  )
  ON CONFLICT (fecha) DO NOTHING
  RETURNING id
),

-- 2) Las dos recetas: una COMIDA_TERMO y una CENA.
nuevas_recetas AS (
  INSERT INTO recetas (
    menu_id, tipo, nombre, tiempo_min, proteina_principal, verduras,
    ingredientes, pasos, pasos_robot, robot_nota,
    consejo_termo, seguridad, por_que_es_completa
  )
  SELECT nuevo_menu.id, r.*
  FROM nuevo_menu
  CROSS JOIN (VALUES
    (
      'COMIDA_TERMO',
      'Guiso de garbanzos con merluza y calabaza',
      35,
      'merluza',
      ARRAY['calabaza', 'cebolla', 'zanahoria']::text[],
      $j$[
        {"nombre": "merluza (lomos sin espinas)", "cantidad_peque": "1 trozo del tamaño de su palma", "cantidad_familia": "3 lomos medianos", "categoria": "CARNE_PESCADO"},
        {"nombre": "garbanzos cocidos de bote", "cantidad_peque": "2 cucharadas", "cantidad_familia": "1 bote", "categoria": "DESPENSA"},
        {"nombre": "calabaza", "cantidad_peque": "un puñado en dados", "cantidad_familia": "un trozo como un puño grande", "categoria": "FRUTA_VERDURA"},
        {"nombre": "zanahoria", "cantidad_peque": "media zanahoria pequeña", "cantidad_familia": "2 zanahorias", "categoria": "FRUTA_VERDURA"},
        {"nombre": "cebolla", "cantidad_peque": "un trocito", "cantidad_familia": "media cebolla", "categoria": "FRUTA_VERDURA"},
        {"nombre": "aceite de oliva virgen extra", "cantidad_peque": "un chorrito", "cantidad_familia": "2 cucharadas", "categoria": "DESPENSA"},
        {"nombre": "caldo de verduras", "cantidad_peque": "medio vaso", "cantidad_familia": "2 vasos", "categoria": "DESPENSA"}
      ]$j$::jsonb,
      $j$[
        {"texto": "Pica la cebolla y la zanahoria muy finas y pocha en una cazuela con el aceite a fuego suave.", "minutos": 8},
        {"texto": "Añade la calabaza en dados pequeños y el caldo. Cuece tapado hasta que la calabaza esté tierna.", "minutos": 15},
        {"texto": "Incorpora los garbanzos escurridos y la merluza en trozos. Cuece a fuego suave sin remover mucho.", "minutos": 6},
        {"texto": "Revisa con los dedos que la merluza no tenga espinas y aplasta un poco los garbanzos de la peque.", "minutos": null}
      ]$j$::jsonb,
      $j$[
        {"texto": "Pica la cebolla y la zanahoria muy finas.", "programa": null, "minutos": null, "temperatura": null},
        {"texto": "Pon el aceite, la cebolla y la zanahoria en la cubeta y sofríe con la tapa abierta, removiendo de vez en cuando.", "programa": "Fritos", "minutos": 8, "temperatura": null},
        {"texto": "Añade la calabaza en dados pequeños y el caldo, cierra la tapa y cocina.", "programa": "Guisos", "minutos": 15, "temperatura": null},
        {"texto": "Incorpora los garbanzos escurridos y la merluza en trozos y termina a fuego suave sin remover mucho.", "programa": "Fuego lento", "minutos": 6, "temperatura": null},
        {"texto": "Revisa con los dedos que la merluza no tenga espinas y aplasta un poco los garbanzos de la peque.", "programa": null, "minutos": null, "temperatura": null}
      ]$j$::jsonb,
      'Usa Recalentar justo antes de llenar el termo: el mantener caliente del robot (~60 °C) no basta para el termo.',
      'Calienta el termo con agua hirviendo 5 minutos antes de llenarlo y mete el guiso muy caliente, con algo de caldo para que no se seque.',
      'Aplasta ligeramente los garbanzos con un tenedor y desmenuza la merluza en lascas comprobando que no queden espinas.',
      'Legumbre y pescado aportan proteína y hierro; la calabaza y la zanahoria, verdura y fibra; el aceite de oliva, grasa saludable.'
    ),
    (
      'CENA',
      'Tortilla francesa con calabacín y tomate',
      15,
      'huevo',
      ARRAY['calabacín', 'tomate']::text[],
      $j$[
        {"nombre": "huevos", "cantidad_peque": "1 huevo", "cantidad_familia": "5 huevos", "categoria": "LACTEOS_HUEVOS"},
        {"nombre": "calabacín", "cantidad_peque": "un trozo como un dedo", "cantidad_familia": "1 calabacín mediano", "categoria": "FRUTA_VERDURA"},
        {"nombre": "tomate maduro", "cantidad_peque": "medio tomate pequeño", "cantidad_familia": "2 tomates", "categoria": "FRUTA_VERDURA"},
        {"nombre": "aceite de oliva virgen extra", "cantidad_peque": "unas gotas", "cantidad_familia": "1 cucharada", "categoria": "DESPENSA"},
        {"nombre": "pan", "cantidad_peque": "una rebanada pequeña", "cantidad_familia": "media barra", "categoria": "OTROS"}
      ]$j$::jsonb,
      $j$[
        {"texto": "Ralla el calabacín y saltéalo en la sartén con unas gotas de aceite.", "minutos": 4},
        {"texto": "Bate los huevos, mézclalos con el calabacín y cuaja la tortilla por los dos lados, bien hecha.", "minutos": 3},
        {"texto": "Pela el tomate, quítale las semillas y córtalo en tiras finas para acompañar.", "minutos": null}
      ]$j$::jsonb,
      NULL,                                              -- pasos_robot: la tortilla es mejor a mano
      NULL,                                              -- robot_nota
      NULL,                                              -- consejo_termo: solo en la comida
      'El huevo siempre bien cuajado. El tomate pelado y en tiras blandas; el pan en tiras, no en bolitas.',
      'El huevo da proteína completa, el calabacín y el tomate aportan verdura y el pan, hidratos para la noche.'
    )
  ) AS r(tipo, nombre, tiempo_min, proteina_principal, verduras,
         ingredientes, pasos, pasos_robot, robot_nota,
         consejo_termo, seguridad, por_que_es_completa)
  RETURNING id
)

-- 3) La lista de la compra del menú (todos los ingredientes, también los básicos).
INSERT INTO items_compra (menu_id, nombre, cantidad, categoria)
SELECT nuevo_menu.id, i.nombre, i.cantidad, i.categoria
FROM nuevo_menu
CROSS JOIN (VALUES
  ('merluza (lomos sin espinas)',  '3 lomos medianos',           'CARNE_PESCADO'),
  ('garbanzos cocidos de bote',    '1 bote',                     'DESPENSA'),
  ('calabaza',                     'un trozo como un puño grande','FRUTA_VERDURA'),
  ('zanahoria',                    '2 zanahorias',               'FRUTA_VERDURA'),
  ('cebolla',                      'media cebolla',              'FRUTA_VERDURA'),
  ('calabacín',                    '1 calabacín mediano',        'FRUTA_VERDURA'),
  ('tomate maduro',                '2 tomates',                  'FRUTA_VERDURA'),
  ('huevos',                       '5 huevos',                   'LACTEOS_HUEVOS'),
  ('aceite de oliva virgen extra', '3 cucharadas',               'DESPENSA'),
  ('caldo de verduras',            '2 vasos',                    'DESPENSA'),
  ('pan',                          'media barra',                'OTROS')
) AS i(nombre, cantidad, categoria);

COMMIT;

-- Comprobación rápida (opcional): debe devolver 1 menú, 2 recetas y N productos.
-- SELECT m.fecha, m.dia_semana,
--        (SELECT count(*) FROM recetas r      WHERE r.menu_id = m.id) AS recetas,
--        (SELECT count(*) FROM items_compra i WHERE i.menu_id = m.id) AS productos
-- FROM menus m WHERE m.fecha = DATE '2026-11-30';
