# SPEC 04 — Leaderboard real y tabla de juegos en Supabase

> **Estado:** Aprobado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-15
> **Objetivo:** Crear las tablas `games` y `scores` en Supabase y conectarlas para que el Salón de la Fama y el Top 10 de cada juego lean datos reales y el botón «GUARDAR PUNTUACIÓN» del reproductor escriba en la base de datos.

---

## Por qué existe esta spec

La SPEC 02 dejó Supabase conectado pero sin tablas, y dejó abierta la decisión de las reglas de RLS de las puntuaciones. Esta spec es la primera con tablas y fija el patrón de acceso a datos: lectura pública con RLS y escritura solo desde el servidor.

Estado actual del repo:

- `lib/games.ts` contiene el catálogo (`GAMES`, 8 juegos) y `seededScores(seed, count)`, que genera filas falsas deterministas.
- `components/hall-of-fame.tsx` (cliente) usa `seededScores(tab.length * 23 + 7, 12)` por pestaña; `app/games/[id]/page.tsx` usa `seededScores(id.length * 17 + 3, 10)`.
- `components/game-player.tsx` llama a `saveScore({ game, score, name })` del `AuthProvider`, que escribe en `localStorage` (`av_scores`). El nombre sale del modal (`nameEdit ?? user?.name ?? "INVITADO"`).
- La sesión sigue simulada (`av_user`). No hay Supabase Auth.
- `list_tables` del proyecto de Supabase devuelve vacío: no existe ninguna tabla.
- La SPEC 02 prohibió claves de servicio; esta spec introduce una, solo en servidor (ver decisiones).

---

## Alcance

**Dentro:**

- Tabla `games` en Supabase, sembrada con los 8 juegos de `lib/games.ts` (incluidos `best` y `plays` tal cual).
- Tabla `scores` en Supabase con RLS: lectura pública y sin política de inserción para `anon` ni `authenticated`.
- Migraciones SQL versionadas en `supabase/migrations/`, aplicadas con la herramienta `apply_migration` del MCP de Supabase.
- Seed de puntuaciones: las filas que hoy produce `seededScores` para cada juego, marcadas con `is_seed = true`, visibles junto a las reales y sin diferencia en la UI.
- Cliente de servidor con clave secreta (`lib/supabase/admin.ts`), usado solo por la Server Action de escritura.
- Server Action `submitScore` con validación (nombre de 1 a 10 caracteres, puntuación entera ≥ 0, juego existente).
- Capa de lectura `lib/scores.ts` (`getTopScores`, `getTopScoresByGame`).
- `/hall-of-fame`: el top por juego (12 filas) viene de Supabase y sustituye a `seededScores`.
- `/games/[id]`: el Top 10 viene de Supabase y sustituye a `seededScores`.
- Reproductor: «GUARDAR PUNTUACIÓN» escribe en Supabase y conserva el guardado actual en `localStorage` (`av_scores`) como respaldo.
- Estados de carga, vacío y error en las dos pantallas que leen el ranking.
- `.env.example`, `README.md` y `CLAUDE.md` actualizados.

**Fuera de alcance (para futuras specs):**

- Supabase Auth y la columna `user_id`: el envío es anónimo con nombre libre.
- Límite de envíos por IP o por minuto (rate limit).
- Tope de puntuación máxima por juego y cualquier medida anticheat; la validación solo comprueba tipo y rango básico.
- Leer el catálogo (`/`, `/library`, tarjetas, cabeceras) desde `games`: esas pantallas siguen usando `lib/games.ts`.
- Calcular `best` y `plays` desde `scores` o registrar partidas jugadas: siguen siendo datos sembrados.
- Marca visible de «demo» en las filas sembradas.
- Mostrar las puntuaciones propias de `av_scores` en el ranking o el marcador «TÚ» real del Salón de la Fama; el marcador simulado actual no cambia.
- Supabase local con Docker, CLI de Supabase y `config.toml`.
- Tipos generados de la base de datos (`supabase gen types`).
- Paginación, filtros por periodo (semana/mes) y búsqueda en el ranking.
- Tiempo real (Realtime) o refresco automático del ranking.
- Cambios visuales más allá de los estados vacío y de error.
- Tests automatizados.

---

## Modelo de datos

Dos tablas en el esquema `public`. Las columnas de `games` replican el tipo `Game` de `lib/types.ts`.

```sql
-- supabase/migrations/0001_games_and_scores.sql
create table public.games (
  id         text primary key,            -- slug de ruta: "rocas", "caida", ...
  title      text not null,
  short      text not null,
  long       text not null,
  cat        text not null check (cat in ('ARCADE','PUZZLE','SHOOTER','VERSUS')),
  cover      text not null,               -- clase CSS: "cover-rocas"
  color      text not null check (color in ('cyan','magenta','yellow','green')),
  best       integer not null,            -- sembrado, no se recalcula
  plays      text not null                -- texto ya formateado: "15.6K"
);

create table public.scores (
  id         uuid primary key default gen_random_uuid(),
  game_id    text not null references public.games(id),
  name       text not null check (char_length(name) between 1 and 10),
  score      integer not null check (score >= 0),
  is_seed    boolean not null default false,
  created_at timestamptz not null default now()
);

create index scores_game_score_idx on public.scores (game_id, score desc);

alter table public.games  enable row level security;
alter table public.scores enable row level security;

create policy "games_read_all"  on public.games  for select to anon, authenticated using (true);
create policy "scores_read_all" on public.scores for select to anon, authenticated using (true);
-- Sin políticas de insert/update/delete: solo escribe la clave secreta (omite RLS).
```

Contratos de TypeScript (nombres propuestos, en `lib/types.ts` y `lib/scores.ts`):

```ts
// Fila del ranking tal como la consumen las pantallas (misma forma que ScoreRow actual).
export interface ScoreRow {
  rank: number;
  name: string;
  score: number;
  date: string; // "DD/MM/AAAA", derivada de created_at
}

export type SubmitScoreResult = { ok: true } | { ok: false; error: string };

// submitScore({ game, score, name }) -> Promise<SubmitScoreResult>
```

Variables de entorno nuevas (solo servidor, sin prefijo `NEXT_PUBLIC_`):

```bash
# .env.example
SUPABASE_SECRET_KEY=
```

Convenciones:

- `ScoreRow.date` pasa de `DD/MM/2026` fijo a `DD/MM/AAAA` derivado de `created_at`. El orden es `score desc`, desempate por `created_at asc`, y `rank` se asigna en la capa de lectura (1..n).
- Las filas sembradas usan fechas dentro de 2026 y `is_seed = true`.
- `scores.game_id` referencia `games.id`; `games.id` es el mismo slug que `Game.id`.

---

## Plan de implementación

Antes de escribir código, leer en `node_modules/next/dist/docs/` las guías de Server Actions, de `cacheComponents` (lectura de datos bajo `<Suspense>`) y de componentes servidor/cliente. Consultar también la documentación vigente de Supabase sobre claves secretas y RLS.

1. **Esquema (manual + MCP).** Crear `supabase/migrations/0001_games_and_scores.sql` con el SQL del modelo y aplicarlo con `apply_migration`. Verificación: `list_tables` muestra `games` y `scores` con RLS activado; `get_advisors` (seguridad) no reporta tablas sin RLS.
2. **Seed.** Crear `supabase/migrations/0002_seed_games_and_scores.sql` con los 8 juegos de `lib/games.ts` y, por juego, las filas que produce `seededScores(id.length * 17 + 3, 10)` para el Top 10 y `seededScores(tab.length * 23 + 7, 12)` para el Salón (sin duplicar nombre y puntuación por juego), todas con `is_seed = true`. Aplicarla con `apply_migration`. Verificación: `select game_id, count(*) from scores group by 1` devuelve al menos 12 filas por juego.
3. **Variable secreta.** Añadir `SUPABASE_SECRET_KEY` a `.env.local` (clave secreta del dashboard) y a `.env.example` vacía. Verificación: `git status` muestra `.env.example` y no `.env.local`.
4. **Cliente administrador.** Crear `lib/supabase/admin.ts` con `createClient` de `@supabase/supabase-js`, `auth: { persistSession: false }`, leyendo `NEXT_PUBLIC_SUPABASE_URL` y `SUPABASE_SECRET_KEY`; si falta alguna lanza un error que nombra la variable, sin volcar valores. Verificación: `npm run lint` y `npm run build` sin errores; ningún archivo con `"use client"` importa este módulo.
5. **Capa de lectura.** Crear `lib/scores.ts` con `getTopScores(gameId, limit)` y `getTopScoresByGame(limit)` sobre el cliente de `lib/supabase/server.ts`: ordena por `score desc, created_at asc`, asigna `rank` y formatea `date`. Verificación: build sin errores de tipos; una llamada de prueba desde una página devuelve filas ordenadas.
6. **Top 10 en `/games/[id]`.** Sustituir `seededScores` en `app/games/[id]/page.tsx` por `getTopScores(id, 10)` dentro de un límite `<Suspense>` con un esqueleto, más estado vacío («Aún no hay puntuaciones») y estado de error. Verificación: `/games/rocas` muestra 10 filas de Supabase.
7. **Salón de la Fama.** Convertir la carga de datos de `app/hall-of-fame/page.tsx` a servidor (`getTopScoresByGame(12)` bajo `<Suspense>`) y pasar las filas por props a `components/hall-of-fame.tsx`, que conserva las pestañas y el marcador simulado y deja de importar `seededScores`. Verificación: cada pestaña muestra las filas de su juego.
8. **Server Action de escritura.** Crear `app/games/[id]/play/actions.ts` (propuesta) con `submitScore`: valida `game` (existe en `games`), `score` (entero ≥ 0) y `name` (recortado, 1 a 10 caracteres), inserta con el cliente administrador con `is_seed = false` y devuelve `SubmitScoreResult` sin datos sensibles. Verificación: build sin errores; una llamada con datos inválidos devuelve `{ ok: false, error }` y no inserta.
9. **Conectar el modal.** Modificar `components/game-player.tsx`: «GUARDAR PUNTUACIÓN» llama a `saveScore` (respaldo local) y a `submitScore`; muestra «Guardado» o un mensaje de error sin cerrar el modal, y evita el doble envío mientras la petición está en curso. Verificación: guardar una puntuación en `/games/rocas/play` añade una fila `is_seed = false` y aparece en `/games/rocas`.
10. **Documentación.** Actualizar `README.md` (tablas, migraciones, `SUPABASE_SECRET_KEY`) y `CLAUDE.md` (Supabase ya tiene `games` y `scores`; la clave secreta solo en servidor; el catálogo de la UI sigue en `lib/games.ts`). Verificación: un lector nuevo puede reproducir el esquema y el seed solo con el README.
11. **Retirar código muerto.** Quitar `seededScores` de `lib/games.ts` si ya nadie lo importa (`git grep seededScores`) y de `PLAYERS` lo que quede sin uso. Verificación: lint y build sin errores.

Cada paso deja la app arrancable con `npm run dev`.

---

## Criterios de aceptación

- [ ] `npm run lint` termina sin errores ni warnings.
- [ ] `npm run build` termina sin errores.
- [ ] `list_tables` muestra `games` y `scores` con RLS activado en ambas.
- [ ] `games` contiene los 8 juegos con los mismos `id`, `best` y `plays` que `lib/games.ts`.
- [ ] `scores` contiene al menos 12 filas por juego con `is_seed = true`.
- [ ] Un `insert` en `scores` con la clave publicable (cliente `anon`) es rechazado por RLS.
- [ ] Un `select` en `scores` con la clave publicable devuelve filas.
- [ ] `get_advisors` de seguridad no reporta tablas sin RLS ni políticas de escritura abiertas.
- [ ] `SUPABASE_SECRET_KEY` no tiene prefijo `NEXT_PUBLIC_`, no aparece en el código del cliente (`git grep` y búsqueda en `.next/static` no la encuentran) y `.env.local` no aparece en `git status`.
- [ ] `/hall-of-fame` muestra, por pestaña, 12 filas ordenadas por puntuación descendente con `rank` 1..12 y fechas `DD/MM/AAAA`.
- [ ] `/games/[id]` muestra el Top 10 del juego desde Supabase, ordenado por puntuación descendente.
- [ ] Con la tabla `scores` vacía para un juego, la pantalla muestra el estado vacío y no falla.
- [ ] Con `NEXT_PUBLIC_SUPABASE_URL` incorrecta, las pantallas de ranking muestran un mensaje de error y el resto de la página sigue visible.
- [ ] «GUARDAR PUNTUACIÓN» en `/games/rocas/play` añade una fila con `game_id = 'rocas'`, el nombre del modal y la puntuación final, con `is_seed = false`.
- [ ] La puntuación guardada aparece en `/games/rocas` y en la pestaña ROCAS de `/hall-of-fame` tras recargar, si entra en el top.
- [ ] El guardado sigue añadiendo la entrada a `av_scores` en `localStorage`.
- [ ] Un nombre vacío, de 11 caracteres o una puntuación negativa o no entera es rechazado por `submitScore` y no inserta ninguna fila.
- [ ] Un `game` inexistente es rechazado por `submitScore` y no inserta ninguna fila.
- [ ] Si Supabase no responde, el modal muestra un error, la puntuación sigue guardada en `av_scores` y el modal no se cierra.
- [ ] Pulsar «GUARDAR PUNTUACIÓN» dos veces seguidas inserta una sola fila.
- [ ] `git grep seededScores` no devuelve resultados.
- [ ] `/`, `/library`, `/about` y `/auth` siguen respondiendo sin errores en consola.
- [ ] La consola del navegador no muestra errores en `/hall-of-fame`, `/games/rocas` y `/games/rocas/play` en escritorio (1440 px) ni al recargar.

---

## Decisiones tomadas y descartadas

- **Sí:** envío anónimo con nombre libre. **No:** exigir Supabase Auth; bloquearía la spec y dejaría sin ranking a los invitados, que es lo que hace hoy el modal. La columna `user_id` se añade en la spec de auth.
- **Sí:** tabla `games` sembrada desde `lib/games.ts` y usada como clave foránea de `scores`. **No:** migrar todo el catálogo y borrar `lib/games.ts`; toca todas las pantallas y el riesgo con `cacheComponents` no compensa en esta spec.
- **Sí:** `lib/games.ts` sigue siendo la fuente del catálogo en la UI. **Consecuencia aceptada:** el catálogo vive duplicado en `lib/games.ts` y en `games`; un juego nuevo se da de alta en ambos sitios hasta que una spec migre las pantallas del catálogo.
- **Sí:** RLS con lectura pública y sin política de inserción; la escritura pasa por una Server Action con clave secreta. **No:** política de insert abierta para `anon`; cualquiera podría insertar filas arbitrarias desde el navegador con la clave publicable.
- **Sí (cambia la SPEC 02):** una clave secreta, solo en servidor (`SUPABASE_SECRET_KEY`, sucesora de `service_role`). **No:** `NEXT_PUBLIC_*` ni usarla desde componentes cliente. La SPEC 02 la excluyó porque entonces no había escritura; ahora es necesaria.
- **Sí:** validación básica en servidor (nombre, tipo y rango, juego existente). **No:** tope de puntuación por juego ni rate limit; el usuario no los pidió y exigen decidir máximos por juego o infraestructura extra. Se asume que las puntuaciones pueden falsificarse (ver riesgos).
- **Sí:** filas sembradas con `is_seed = true`, sin diferencia visible. **No:** marca «DEMO» en la UI, porque se buscaba un ranking poblado. **No:** filas sin marca; luego no se podrían borrar en bloque.
- **Sí:** el seed reproduce lo que genera `seededScores` hoy. **No:** inventar datos nuevos; se conserva el contenido de las pantallas.
- **Sí:** conservar `av_scores` como respaldo local. **No:** retirarlo; sin él, un fallo de red perdería la puntuación.
- **Sí:** `best` y `plays` sembrados en `games`, sin recálculo. **No:** `best = MAX(scores)` ni `plays` real; requiere registrar partidas jugadas y se aborda aparte.
- **Sí:** migraciones SQL en `supabase/migrations/` aplicadas con el MCP. **No:** CLI de Supabase ni `config.toml`; siguen fuera de alcance como en la SPEC 02. La carpeta se crea ahora porque ya hay una tabla que versionar.
- **Sí:** lectura desde Server Components con el cliente de servidor de la SPEC 02. **No:** consultar desde el navegador con `lib/supabase/client.ts`; añadiría estados de carga en cliente y datos sin renderizar en el servidor.
- **Nota:** nombres de archivos (`lib/scores.ts`, `lib/supabase/admin.ts`, `app/games/[id]/play/actions.ts`, `supabase/migrations/`) y de la variable `SUPABASE_SECRET_KEY` son una propuesta de esta spec, no una decisión previa del repo.

---

## Riesgos identificados

| Riesgo                                                                        | Mitigación                                                                                                                                 |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Las puntuaciones pueden falsificarse (nombre libre, sin auth, sin tope)       | Aceptado en esta spec; validación básica en servidor; `is_seed` y el esquema permiten limpiar filas; auth y anticheat van en specs propias |
| Spam de inserciones desde la Server Action                                    | Aceptado; la spec de rate limit lo cubrirá; el índice y los `limit` de lectura acotan el coste                                             |
| Filtrar la clave secreta al cliente                                           | Sin prefijo `NEXT_PUBLIC_`, módulo solo importado desde la Server Action y criterio de aceptación con búsqueda en `.next/static`           |
| `cacheComponents`: lecturas dinámicas fuera de `<Suspense>` rompen el build   | Cada lectura va dentro de un límite `<Suspense>`; leer la guía antes del paso 5                                                            |
| `hall-of-fame.tsx` es un componente cliente y hoy genera los datos en cliente | Los datos se leen en un Server Component y bajan por props; el cliente solo gestiona la pestaña activa                                     |
| Seed y catálogo desincronizados con `lib/games.ts`                            | El seed copia el contenido actual; la duplicación queda documentada hasta migrar el catálogo                                               |
| La migración se aplica dos veces o parcialmente                               | `apply_migration` registra la versión; el seed va en una migración aparte para poder corregirlo sin tocar el esquema                       |
| Cambios de Supabase en claves (`sb_secret_...` frente a `service_role`)       | Consultar la documentación vigente antes del paso 3; el cliente solo depende del nombre de la variable                                     |
| Doble envío desde el modal                                                    | Estado «enviando» que deshabilita el botón (criterio de aceptación)                                                                        |

---

## Qué **no** está en esta spec

- Autenticación real, `user_id` ni vínculo con cuentas.
- Rate limit, anticheat o tope de puntuación por juego.
- Catálogo leído desde `games` en `/`, `/library` y tarjetas.
- `best` y `plays` calculados desde datos reales.
- Marca visible de datos de demostración.
- Puntuaciones propias de `av_scores` mezcladas en el ranking.
- Paginación, filtros por periodo, Realtime.
- Supabase local con Docker, CLI, `config.toml` o tipos generados.
- Tests automatizados.

Cada uno de ellos, si se aborda, va en su propia spec.
