# gizadiet · Menú de la peque

App web familiar para consultar en la tablet el menú diario de la peque: la **comida para el termo** de la guardería y una **cena ligera**.

La app **no genera recetas**. Cada tarde, una tarea programada de IA lee el historial con SQL y escribe el menú del día siguiente directamente en la base de datos (Neon). La app lo muestra y guarda lo que hacéis vosotros: valoraciones, notas, la lista de la compra y la despensa.

- **Inicio**: pestañas Hoy y Mañana, raciones "Solo la peque / Peque + 2 adultos", aviso "Para dejar preparado esta noche" a partir de las 15:00, y valoración con 👍/👎, ⭐ y nota.
- **Modo cocina**: un paso por pantalla, la pantalla no se apaga y hay varios temporizadores manuales a la vez.
- **Robot Beprochef Delicook**: cada receta puede traer pasos "a mano" y "con el robot". La ficha tiene un selector A mano / Robot, y "Empezar a cocinar" pregunta "¿Cómo quieres hacerla?". Con el robot, cada paso muestra su programa y tiempo (p. ej. "GUISOS · 25 min").
- **Compra**: "¿Sigues teniendo…?" para lo que hay en la despensa, botones "En casa / Comprar" para el resto y una pestaña "Para comprar" agrupada por secciones del súper. Rango: mañana o esta semana. Se sincroniza entre tablets cada 15 s.
- **Historial**: agrupado por semanas, con buscador por plato o ingrediente y filtros.
- **Ajustes**: editar la despensa, elegir la forma de cocinar preferida (Preguntar siempre / A mano / Robot; se guarda en cada tablet) y cerrar sesión.

Stack: Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Prisma 7 · Neon Postgres · Vercel.

---

## 1. Crear la base de datos en Neon

1. En [console.neon.tech](https://console.neon.tech), crea un proyecto (región **Frankfurt**, `aws-eu-central-1`, que es la más cercana a Madrid y coincide con la región de Vercel configurada en `vercel.json`).
2. Pulsa **Connect** y copia dos cadenas de conexión:
   - **Con pooling** (el host contiene `-pooler`) → `DATABASE_URL`
   - **Sin pooling** (el mismo host sin `-pooler`) → `DIRECT_URL`

> Recomendado: crea también una rama `dev` en Neon para hacer pruebas sin tocar los datos reales.

## 2. Configurar en local

```bash
npm install
cp .env.example .env      # y rellena las 4 variables
```

| Variable | Para qué sirve |
|---|---|
| `DATABASE_URL` | Conexión **con pooling**. La usa la app. |
| `DIRECT_URL` | Conexión **directa**. La usan las migraciones y el seed. |
| `FAMILIA_PIN` | PIN para entrar en la app. |
| `AUTH_SECRET` | Secreto para firmar la cookie de sesión: `openssl rand -hex 32` |

## 3. Migrar y sembrar

```bash
npm run db:migrate   # crea las tablas, CHECKs y triggers
npm run db:seed      # opcional: 3 menús de ejemplo (ayer, hoy y mañana)
npm run dev          # http://localhost:3000
```

El seed no toca la despensa. Así, la primera vez que abras la app verás la pantalla "¿Qué tenéis siempre en casa?".

## 4. Desplegar en Vercel

1. Importa el repositorio de GitHub en un proyecto de Vercel (framework: Next.js; el resto, por defecto).
2. En **Settings → Environment Variables** añade `DATABASE_URL`, `DIRECT_URL`, `FAMILIA_PIN` y `AUTH_SECRET`, con los valores de **producción**. Usa un `AUTH_SECRET` distinto del de local.
3. Despliega. La compilación ejecuta `prisma generate && next build`.
4. Las migraciones **no** se ejecutan al desplegar. Cuando haya una migración nueva, lánzala tú contra la base de producción:
   ```bash
   DIRECT_URL="<cadena directa de producción>" npx prisma migrate deploy
   ```

Las páginas se leen siempre de la base de datos, así que un menú insertado por SQL aparece sin volver a desplegar.

## 5. Abrir en la tablet

1. Abre la URL de Vercel en el navegador e introduce el PIN. La tablet lo recordará 90 días.
2. Añade la app a la pantalla de inicio para abrirla a pantalla completa:
   - **iPad (Safari)**: botón Compartir → "Añadir a pantalla de inicio".
   - **Android (Chrome)**: menú ⋮ → "Añadir a pantalla de inicio" / "Instalar aplicación".

En iPad no hay vibración, así que el aviso de los temporizadores es solo sonoro. El sonido se activa con el primer toque en "Iniciar".

---

## Contrato con la tarea programada

| Archivo | Qué hace |
|---|---|
| [docs/insertar-menu.sql](docs/insertar-menu.sql) | Inserta el menú de un día (2 recetas + lista de la compra) en una sola transacción. Es idempotente: si la fecha ya existe, no hace nada. |
| [docs/consultar-historial.sql](docs/consultar-historial.sql) | Devuelve las recetas de los últimos 90 días con sus valoraciones y, aparte, las favoritas de cualquier fecha. |

Puntos clave del contrato:

- La base de datos rellena sola `dia_semana` y `nombre_normalizado` (con triggers).
- `tipo`, `categoria`, `estado` y `valoracion` son texto con `CHECK`: un valor no permitido hace fallar todo el `INSERT`, sin dejar datos a medias.
- `items_compra` debe incluir **todos** los ingredientes, también los básicos. La app los cruza con la despensa.
- `pasos` es la versión a mano. `pasos_robot` es la versión con el robot Delicook (`[{ texto, programa, minutos, temperatura }]`), o `NULL` si la receta es mejor a mano. `programa` es uno de: Guisos, Sopas, Arroz, Pasta, Vapor, Recalentar, Mijoter, Horno, Fritos, Plancha, Postres, Yogur, Esterilizar o Fuego lento; vale `null` en los pasos fuera del robot. `robot_nota` guarda consejos como el inicio diferido o "Recalentar antes del termo".
- "Hoy" y "mañana" se calculan siempre en hora de **Europe/Madrid**.

Para ejecutar un `.sql` sin `psql`: `npm run sql -- docs/consultar-historial.sql`. También puedes pegarlo en el SQL Editor de Neon.

## Scripts

| Script | |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Compilación y servidor de producción |
| `npm run lint` · `npm run typecheck` | ESLint y TypeScript |
| `npm test` | Tests de la lógica (fechas en Madrid, despensa, lista de la compra, temporizadores) |
| `npm run db:migrate` · `npm run db:seed` | Migraciones y datos de ejemplo |

## Estructura

```
prisma/            esquema, migraciones (con CHECKs y triggers a mano) y seed
docs/              contrato SQL para la tarea programada
src/proxy.ts       pide el PIN (cookie httpOnly firmada, 90 días)
src/lib/           datos, fechas en Madrid, normalización, lógica de compra y temporizadores
src/app/(app)/     Inicio, Compra, Historial, Ajustes (con barra inferior)
src/app/cocina/    modo cocina a pantalla completa
src/app/api/       rutas JSON para la sincronización entre tablets
public/            logo, favicon e iconos de la PWA
```

Identidad: logo de `public/logo.svg` con el nombre en Nunito 800; color de acento `#5B74A6` (el azul del logo) y fondo `#FBF7F0`. Para texto sobre fondo claro se usa un azul algo más oscuro (`#465D8C`), porque `#5B74A6` no llega al contraste AA en texto pequeño.
