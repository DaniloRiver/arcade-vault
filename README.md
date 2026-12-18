## Arcade Vault

Es una plataforma para jugar online y competir por la mayor cantidad de puntos.

## Usa Spec Driven Design

Basado en /spec y /spec-impl

Siguiendo las buenas practicas recomendadas aquí:
https://github.com/Klerith/fernando-skills

## Skills usadas

```bash
npx skills@latest add Klerith/fernando-skills
```

## Commands

- `npm run dev` — dev server (Turbopack) at http://localhost:3000
- `npm run build` / `npm run start` — production build / serve
- `npm run lint` — ESLint (flat config, `eslint-config-next` core-web-vitals + typescript)

## Configuración de Supabase

La app lee y guarda el ranking en Supabase. Sin estos pasos las pantallas de ranking muestran un mensaje de error, pero el resto de la app funciona.

1. Crea un proyecto en [supabase.com](https://supabase.com/dashboard).
2. Copia `.env.example` a `.env.local` y rellena las variables (Project Settings → API Keys):

   | Variable                               | Qué es                                  | Dónde se usa                                     |
   | -------------------------------------- | --------------------------------------- | ------------------------------------------------ |
   | `NEXT_PUBLIC_SUPABASE_URL`             | URL del proyecto                        | navegador y servidor                             |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | clave publicable (`sb_publishable_...`) | navegador y servidor; solo lectura gracias a RLS |
   | `SUPABASE_SECRET_KEY`                  | clave secreta (`sb_secret_...`)         | **solo servidor**; omite RLS                     |

   La clave secreta nunca lleva prefijo `NEXT_PUBLIC_`, no se importa desde componentes cliente y no se sube al repositorio. Solo la usa `lib/supabase/admin.ts`, desde la Server Action que guarda puntuaciones. Next.js solo lee `.env.local` al arrancar: reinicia `npm run dev` tras cambiarlo.

3. Crea las tablas y carga los datos ejecutando, **en orden**, los archivos de `supabase/migrations/` (en el SQL Editor del dashboard, o con la herramienta `apply_migration` del MCP de Supabase):

   | Archivo                              | Contenido                                                                           |
   | ------------------------------------ | ----------------------------------------------------------------------------------- |
   | `0001_games_and_scores.sql`          | tablas `games` y `scores`, índice, RLS y políticas de lectura pública               |
   | `0002_seed_games_and_scores.sql`     | los 8 juegos del catálogo y 22 puntuaciones de ejemplo por juego (`is_seed = true`) |
   | `0003_grants.sql`                    | permisos de tabla: `anon` y `authenticated` solo leen; `service_role` lee e inserta |
   | `0004_add_tetris_game.sql`           | entrada `tetris` en `games` (sin puntuaciones sembradas: su ranking empieza vacío)  |
   | `0005_update_bloque_buster_game.sql` | texto de `bloque-buster` y puntuaciones sembradas reescaladas (máximo real: 2.080)  |

4. Comprueba la conexión: con `npm run dev`, `GET /api/health/supabase` responde `{"ok":true}`, y `/hall-of-fame` muestra el ranking.

### Modelo de datos

- `games`: espejo del catálogo de `lib/games.ts` (`id` es el slug de ruta). `best` y `plays` son datos sembrados que no se recalculan.
- `scores`: `game_id`, `name` (1 a 10 caracteres), `score` (entero ≥ 0), `is_seed` y `created_at`. Las filas con `is_seed = true` son datos de ejemplo y se pueden borrar en bloque con `delete from public.scores where is_seed;`.
- Seguridad: RLS activado y sin políticas de escritura. Nadie puede insertar con la clave publicable; las puntuaciones reales entran por `submitScore` (`app/games/[id]/play/actions.ts`), que valida los datos y escribe con la clave secreta.

### Juegos jugables

`rocas` (Asteroides), `tetris` y `bloque-buster` (Arkanoid) tienen motor real. Los otros 6 juegos del catálogo siguen con una partida simulada en el reproductor (`/games/<id>/play`).

- Motores en `lib/games/<id>/` (TypeScript sin React; dibujan en un `<canvas>` y avisan con callbacks) y un componente cliente `components/<id>-canvas.tsx` por juego.
- `lib/games/registry.ts` (`REAL_GAMES`) registra por `id` el componente canvas, la leyenda de controles y, si el juego lo admite, el selector de nivel inicial. Un juego que no esté ahí conserva la simulación.
- El HUD del reproductor muestra Vidas y Nivel solo si el motor los emite (Tetris no tiene vidas).
- Los recursos estáticos de un juego (p. ej. el spritesheet de `bloque-buster`) se sirven desde `public/games/<id>/`.
- Para añadir otro juego, usa `/add-game` (genera la spec) y después `/spec-impl`.

### Alcance actual

El envío de puntuaciones es anónimo (nombre libre, sin cuenta). La sesión sigue simulada con `localStorage` y no hay límite de envíos ni protección anti-trampas. El catálogo de la interfaz sigue saliendo de `lib/games.ts`: un juego nuevo debe darse de alta también en la tabla `games`.
