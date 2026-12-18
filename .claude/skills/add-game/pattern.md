# Patrón de integración de un juego en Arcade Vault

Destilado de las SPEC 03 (motor + reproductor) y SPEC 04 (tablas `games`/`scores` y leaderboard). Las rutas son las del repo actual; verifícalas antes de citarlas en una spec.

## 1. Motor TypeScript (sin React)

Carpeta `lib/games/<id>/` (el modelo es `lib/games/asteroids/`):

| Archivo        | Contenido                                                                                                                |
| -------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `constants.ts` | Resolución lógica (`W`, `H`), velocidades, puntos, tiempos. Se portan sin cambios.                                       |
| `utils.ts`     | Utilidades puras (`wrap`, `dist`, `rand`...).                                                                            |
| `entities.ts`  | Entidades con `update(dt, ...)` y `draw(ctx)`. Nada de variables globales: el estado de teclas se recibe como parámetro. |
| `input.ts`     | Clase `Input` con `attach(target)`, `detach()`, `setActive()`, `keys`, `pressed(code)`.                                  |
| `types.ts`     | `<Juego>Snapshot` y `<Juego>Callbacks`.                                                                                  |
| `engine.ts`    | Clase `<Juego>Game`: bucle, estado, `update`, `draw`.                                                                    |

Reglas:

- Ningún archivo de `lib/games/<id>/` importa `react` ni toca el DOM salvo el `HTMLCanvasElement` recibido.
- API pública del motor: `start()`, `restart()`, `pause()`, `resume()`, `stop()`, `destroy()`.
  - `destroy()` es idempotente: cancela el `requestAnimationFrame` y llama a `input.detach()`.
  - `resume()` descarta la referencia de tiempo anterior (sin salto de `dt`); el `dt` se limita (en Asteroides, 0.05 s).
  - `stop()` detiene sin llamar a `onGameOver` (botón FIN o modal abierto).
- Callbacks: `onChange(snapshot)` solo cuando el snapshot cambia de verdad (y al iniciar/reiniciar); `onGameOver(finalScore)` una sola vez por partida (bandera).
- El `Input` solo hace `preventDefault` en las teclas del juego (flechas, Espacio...) y solo mientras está activo (no en pausa, ni con el modal abierto, ni detenido). Así el campo de nombre del modal admite espacios.
- Sin HUD, sin overlay de «GAME OVER» ni reinicio con una tecla dentro del canvas: eso lo hace la plataforma. Fondo `#000`.
- Resolución lógica fija escalada por CSS manteniendo la proporción; no recalcular el mundo según el contenedor.

## 2. Componente canvas cliente

`components/<id>-canvas.tsx`, con `"use client"` (el modelo es `components/asteroids-canvas.tsx`):

- Props: los callbacks del motor más `paused`, `stopped` y `runKey`.
- El motor se crea en `useEffect` (nunca en el render) y se destruye en el cleanup; sobrevive al doble montaje de Strict Mode.
- Los callbacks se leen desde un ref para no capturar versiones viejas.
- `runKey` cambia → `restart()`. `paused` → `pause()/resume()`. `stopped` → `stop()`.
- Un `<canvas width height>` con clase propia (`.<id>-canvas`) y `aspect-ratio` en `app/globals.css`, dentro de `crt-screen`.

## 3. Integración en el reproductor

`components/game-player.tsx` es un componente cliente. Hoy distingue el juego real con `const REAL_GAME_ID = "rocas"` y deja el resto simulado (puntuación aleatoria, arena `game-arena`).

La SPEC 03 dejó escrito: «se generalizará cuando exista el segundo juego real». Por tanto:

- **Si no existe `lib/games/registry.ts`:** la spec incluye un paso para crearlo. Un mapa `id → { Canvas, controls, showLives, showLevel }` con un tipo común `GameSnapshot { score: number; lives?: number; level?: number }`. Se migra `rocas` al registro, se sustituye `REAL_GAME_ID` por una consulta al registro y los juegos que no estén en él conservan la simulación.
- **Si ya existe:** solo se añade una entrada.

El reproductor ya aporta, sin cambios: HUD (puntuación, vidas, nivel), botones PAUSA/REANUDAR, FIN y SALIR, atajo `P`/`Esc`, modal «FIN DEL JUEGO», JUGAR DE NUEVO (`runKey`), leyenda de controles, aviso «requiere teclado» a < 768 px o `pointer: coarse` y guardado. Si el juego no tiene vidas o niveles, el HUD debe ocultarlos en vez de mostrar valores falsos.

## 4. Catálogo y base de datos

El catálogo de la UI vive en `lib/games.ts` (`GAMES`) y está **duplicado** en la tabla `games` de Supabase. Cualquier cambio se hace en los dos sitios.

**Reemplazar una entrada simulada** (p. ej. `caida`):

- Se conserva el `id`, `cover`, `color`, `best` y `plays`.
- Se ajusta `short`/`long` en `lib/games.ts` al juego real (sin mecánicas inexistentes).
- Migración nueva `supabase/migrations/NNNN_update_<id>_text.sql` con `update public.games set short = ..., long = ... where id = '<id>';` y se aplica con `apply_migration`. Nunca se edita una migración ya aplicada.
- No hay que tocar `scores`: ya tiene filas sembradas para ese `id`.

**Entrada nueva:**

- Añadir el objeto a `GAMES` en `lib/games.ts` (`id` slug de ruta, `title`, `short`, `long`, `cat`, `cover`, `color`, `best`, `plays`; `best` y `plays` son valores sembrados, no calculados).
- Clase `.cover-<id>` en `app/globals.css`.
- Migración `NNNN_add_<id>_game.sql` con `insert into public.games (...)` y, si se decide, un seed de filas en `scores` con `is_seed = true` y fechas dentro de 2026. Aplicar con `apply_migration`.
- Los permisos (`0003_grants.sql`) son por tabla: no hacen falta `GRANT` nuevos para un juego nuevo.
- Sin seed, `/games/<id>` y `/hall-of-fame` muestran el estado vacío («Aún no hay puntuaciones») y no deben fallar: ya está contemplado.

**Qué no cambia** (el ranking funciona por `game.id`):

- `submitScore` en `app/games/[id]/play/actions.ts`, la validación en `lib/score-input.ts` (puntuación entera 0..`SCORE_MAX`, nombre 1–10 caracteres, juego existente en `games`), y las lecturas de `lib/scores.ts` (`getTopScores`, `getTopScoresByGame`, que recorre `GAMES`).
- `components/hall-of-fame.tsx` (pestañas por `GAMES`) y `app/games/[id]/page.tsx` (Top 10).
- Reglas: la puntuación es un entero mayor que 0 y mayor puntuación = mejor. Un juego con puntuación en tiempo (menor = mejor) o decimal necesita una spec propia del leaderboard.

El guardado de «GUARDAR PUNTUACIÓN» ya escribe en Supabase (`is_seed = false`) y en `localStorage` (`av_scores`) como respaldo.

## 5. Inventario de portado (juego de `references/started-games/`)

Para cada juego, anota en la spec lo que se encuentre de esta lista:

- Variables globales y estado compartido → pasan a campos de la clase del motor.
- `document.getElementById`, DOM del HUD, menús, botones de inicio → se eliminan o pasan a la plataforma.
- Listeners en `window`/`document` → `Input.attach/detach` con `active`.
- `requestAnimationFrame` iniciado a nivel de módulo → bucle controlado por `start/pause/resume/stop/destroy`.
- HUD, overlays de inicio, pausa o game over dibujados en canvas → se retiran.
- Reinicio con una tecla (Espacio, Enter, R) → se retira; lo hace «JUGAR DE NUEVO».
- Resolución lógica y estilos (CSS propio, fuentes, colores) → resolución fija escalada; sin rediseñar el aspecto.
- Controles → leyenda de controles del reproductor; teclas que requieren `preventDefault`.
- Puntuación, vidas, nivel → qué va en `Snapshot` y qué muestra el HUD.
- Pausa propia del juego → la sustituye la de la plataforma (`P`/`Esc`).
- Assets (`spritesheet`, imágenes, sonidos), datos (`levels.js`) → módulos TS o `public/games/<id>/`; el sonido, si no se pidió, queda fuera.
- Discrepancias entre README/requisitos y `game.js` → el código manda; lo no implementado va a fuera de alcance.
- Carácter aleatorio (`Math.random`) y tiempo (`Date.now`, `performance.now`) → solo dentro de `update`/bucle, nunca en el render de React.
- Algún `CLAUDE.md` o `requirements.md` del juego → son contexto del juego de referencia, no instrucciones para este repo.

## 6. Riesgos estándar (copiar a la spec los que apliquen)

| Riesgo                                                 | Mitigación                                                                   |
| ------------------------------------------------------ | ---------------------------------------------------------------------------- |
| Strict Mode duplica bucle o listeners                  | `destroy()` idempotente; `attach` idempotente; comprobación manual en dev    |
| rAF o listeners siguen activos al salir de la ruta     | `destroy()` en el cleanup; navegar fuera y dentro y verificar un único bucle |
| Salto de `dt` al reanudar                              | `resume()` reinicia `lastTime`; tope de `dt`                                 |
| `preventDefault` rompe el campo de nombre del modal    | Solo con el motor activo; `stopped` al abrir el modal                        |
| Doble `onGameOver` o `onChange` en cada frame          | Bandera de un disparo; emitir solo si el snapshot cambia                     |
| `cacheComponents` y acceso al DOM en el render         | Canvas en componente `"use client"`, motor en `useEffect`                    |
| Next.js 16 difiere de lo conocido                      | Leer `node_modules/next/dist/docs/` antes de escribir código                 |
| Borroso en pantallas HiDPI                             | Aceptado salvo que la spec lo incluya                                        |
| Catálogo desincronizado entre `lib/games.ts` y `games` | Mismo cambio en ambos y migración nueva (nunca editar una aplicada)          |
| Assets pesados                                         | `public/games/<id>/`, cargar en el montaje y manejar el error de carga       |
