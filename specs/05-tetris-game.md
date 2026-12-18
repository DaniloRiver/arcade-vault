# SPEC 05 — Tetris: motor real y leaderboard (`tetris`)

> **Estado:** Aprobado
> **Depende de:** SPEC 03, SPEC 04
> **Fecha:** 2026-12-18
> **Objetivo:** Portar `references/started-games/03-tetris/` a un motor TypeScript montado en `/games/tetris/play`, como entrada nueva del catálogo, con HUD, nivel inicial elegible, fin de partida y leaderboard reales.

---

## Por qué existe esta spec

Es el segundo juego real tras Asteroides (SPEC 03) y el primero que usa el leaderboard de la SPEC 04 desde su creación. Obliga a cumplir lo que la SPEC 03 dejó anunciado: «se generalizará cuando exista el segundo juego real» (un registro de motores en lugar de `REAL_GAME_ID`).

Estado actual del repo:

- `components/game-player.tsx` solo reconoce `rocas` (`REAL_GAME_ID`), alimenta el HUD con `AsteroidsSnapshot` y siempre muestra Vidas.
- `components/asteroids-canvas.tsx` y `lib/games/asteroids/` son el modelo del motor (`start/restart/pause/resume/stop/destroy`, `Input` con `active`).
- `.crt-screen` tiene `aspect-ratio: 4 / 3` fijo y `.asteroids-canvas` lo llena con `position: absolute; inset: 0`.
- `lib/games.ts` contiene 8 juegos; `caida` (PUZZLE, magenta, `cover-tetro`) es una simulación y **se mantiene**. La tabla `games` replica ese catálogo (migraciones `0001`–`0003`).
- `lib/scores.ts` y `components/hall-of-fame.tsx` recorren `GAMES`, así que un juego nuevo aparece solo en el Salón de la Fama y en `/games/<id>`.

Referencia (`game.js`, 618 líneas, globales + `document.getElementById` + listener en `document` + `requestAnimationFrame` a nivel de módulo). Resumen del inventario de portado:

- Tablero 10×20 de bloques de 30 px (300×600). **8 piezas**: I, O, T, S, Z, J, L y una **N «tuerca»** 3×3 con hueco central (gris). El README dice 7 y no la menciona; el código manda.
- Rotación horaria con _wall kicks_ `[0, -1, 1, -2, 2]`, pieza fantasma (`globalAlpha 0.2`), vista previa de la siguiente.
- Puntuación: `[0,100,300,500,800] × nivel` (nivel anterior a actualizarse), +1 por fila de soft drop, +2 por celda de hard drop. Nivel `floor(líneas/10)+1`; intervalo de caída `max(100, 1000 − (nivel−1)×90)` ms.
- Fin de partida: la pieza recién generada colisiona (`spawn → endGame`).
- Controles: `←`/`→` mover, `↑`/`X` rotar, `↓` soft drop, `Espacio` hard drop, `P`/`Esc` pausa. El movimiento depende del _auto-repeat_ del sistema operativo (no hay DAS propio).
- Extras de interfaz que **no** se portan salvo los indicados: 4 _skins_, tema claro/oscuro, menú de pausa propio, records locales (`tetris_records`), panel HTML lateral, overlays PAUSE/GAME OVER, reinicio desde el overlay.
- Pendientes de `requirements.md` (menú de pausa, records, skins): el menú y los records los sustituye la plataforma; las skins quedan fuera.

---

## Alcance

**Dentro:**

- Motor TypeScript en `lib/games/tetris/`, sin React ni DOM salvo el `HTMLCanvasElement` recibido.
- Componente cliente `components/tetris-canvas.tsx` montado dentro del `crt-screen`.
- **Registro de motores** `lib/games/registry.ts` y migración de `rocas` a él; `REAL_GAME_ID` desaparece. `GamePlayer` muestra Vidas y Nivel solo si el juego los tiene.
- Entrada nueva `tetris` en `lib/games.ts` y en `games` (migración `0004`), con portada `.cover-tetris` en `app/globals.css`.
- Canvas con resolución lógica fija 800×600 (4:3, igual que el CRT): tablero 300×600 y panel dibujado a su derecha con **LÍNEAS**, **SIGUIENTE** y **COMBO** (actual / máximo), todo centrado.
- HUD de la plataforma con puntuación y nivel reales; sin Vidas.
- Nivel inicial elegible (1–15) mediante un control − N + en el modal de pausa y en el modal «FIN DEL JUEGO». Se aplica al empezar o con JUGAR DE NUEVO.
- Pausa (PAUSA/REANUDAR y `P`/`Esc`), FIN, modal «FIN DEL JUEGO» automático y JUGAR DE NUEVO, como en la SPEC 03.
- Contador de combo máximo (lógica del original) mostrado solo en el panel del canvas.
- Aviso «requiere teclado» en pantallas táctiles/estrechas (reutiliza el existente).
- Leaderboard: «GUARDAR PUNTUACIÓN» escribe en Supabase (`game_id = 'tetris'`) y en `av_scores`; aparece en `/games/tetris` y en la pestaña TETRIS del Salón de la Fama.
- Actualizar `CLAUDE.md` (registro de motores, juegos reales) y `README.md` si menciona los juegos reales.

**Fuera de alcance (para futuras specs):**

- _Skins_ de bloques y selector, tema claro/oscuro y cualquier aspecto distinto del «retro» original.
- Records locales del original (`tetris_records`) y el botón de borrarlos; el ranking es el de la plataforma.
- Menú de pausa propio (Reanudar, Reiniciar, Ver controles); lo cubren los botones de la plataforma.
- Controles táctiles; sonido y música; DAS/ARR propios, _hold_, bolsa de 7, rotación SRS y otros cambios de reglas o rebalanceo.
- Guardar el combo o las líneas en el ranking (la tabla `scores` solo guarda puntuación).
- Persistir el nivel inicial entre sesiones.
- Sembrar puntuaciones ni calcular `best`/`plays`.
- Supabase Auth, rate limit y anticheat.
- Modificar `references/started-games/03-tetris/` (queda intacta).
- Tests automatizados.

---

## Modelo de datos

Sin tablas ni columnas nuevas. Una fila nueva en `games` y sin filas en `scores`. Los permisos (`0003_grants.sql`) son por tabla: no hacen falta `GRANT` nuevos.

Archivos propuestos:

```
lib/games/tetris/
  constants.ts   # COLS, ROWS, BLOCK, W, H, COLORS, PIECES, LINE_SCORES, MAX_DT
  utils.ts       # rotateCW, createBoard
  entities.ts    # Piece, Board (collide, merge, clearLines, ghostY)
  input.ts       # Input propio: keydown con repeat para ←/→/↓; una vez por pulsación para el resto
  types.ts       # TetrisSnapshot, TetrisCallbacks, TetrisOptions
  engine.ts      # clase TetrisGame
components/tetris-canvas.tsx
lib/games/registry.ts   # id -> descriptor del juego real
```

Contrato del motor:

```ts
export interface TetrisSnapshot {
  score: number;
  level: number; // >= startLevel
  lines: number;
}

export interface TetrisCallbacks {
  onChange: (s: TetrisSnapshot) => void; // al cambiar score, level o lines (y al iniciar)
  onGameOver: (finalScore: number) => void; // una sola vez por partida
}

export interface TetrisOptions {
  startLevel: number; // 1..15
}

export class TetrisGame {
  constructor(canvas: HTMLCanvasElement, cb: TetrisCallbacks);
  start(opts: TetrisOptions): void;
  restart(opts: TetrisOptions): void;
  pause(): void;
  resume(): void; // reinicia lastTime: sin salto de dt
  stop(): void; // sin onGameOver (botón FIN)
  destroy(): void; // idempotente: cancela rAF y quita listeners
}
```

Registro de motores y snapshot común para el HUD:

```ts
// lib/games/registry.ts
export interface GameSnapshot {
  score: number;
  lives?: number; // si falta, el HUD oculta Vidas
  level?: number; // si falta, el HUD oculta Nivel
}

export interface GameCanvasProps {
  paused: boolean;
  stopped: boolean;
  runKey: number;
  startLevel: number; // ignorado por los juegos sin nivel inicial
  onChange: (s: GameSnapshot) => void;
  onGameOver: (finalScore: number) => void;
}

export interface RealGame {
  Canvas: React.ComponentType<GameCanvasProps>;
  controls: string; // leyenda bajo el CRT
  startLevel?: { min: number; max: number }; // si existe, se muestra el selector
}

export const REAL_GAMES: Record<string, RealGame> = { rocas: ..., tetris: ... };
```

Constantes portadas sin cambios: `COLS=10`, `ROWS=20`, `BLOCK=30`, `LINE_SCORES=[0,100,300,500,800]`, intervalo `max(100, 1000 − (nivel−1)×90)`, `COLORS` y `PIECES` del «retro» (incluida la N). Lienzo lógico `W=800`, `H=600`; tablero en `x = 160` (160 + 300 + 20 de separación + 160 de panel = 640 de contenido, centrado).

Base de datos (migración `supabase/migrations/0004_add_tetris_game.sql`, aplicada con `apply_migration`):

```sql
insert into public.games (id, title, short, long, cat, cover, color, best, plays) values
  ('tetris', 'TETRIS', '<short>', '<long>', 'PUZZLE', 'cover-tetris', 'cyan', 0, '0');
```

Entrada en `lib/games.ts` (se añade **al final** de `GAMES`, para no cambiar las 6 tarjetas de la portada):

```ts
{ id: "tetris", title: "TETRIS", short: "<short>", long: "<long>",
  cat: "PUZZLE", cover: "cover-tetris", color: "cyan", best: 0, plays: "0" }
```

Texto del catálogo (propuesto, sin mecánicas inexistentes; se ajusta al revisar):

- `short`: «Encaja ocho tipos de pieza y limpia líneas.»
- `long`: «Ocho piezas, incluida una tuerca con hueco, caen por un tablero de 10×20. Muévelas, rótalas y déjalas caer con precisión; cada 10 líneas sube el nivel y la caída se acelera. Una pieza fantasma te muestra dónde aterrizará.»

Convenciones:

- Origen de coordenadas arriba a la izquierda; `board[fila][columna]`, `0` vacío, `1–8` color.
- La puntuación es un entero ≥ 0 (cabe en `scores.score`, validado por `lib/score-input.ts`; sin cambios).

---

## Plan de implementación

Antes de escribir código, leer en `node_modules/next/dist/docs/` las guías de componentes cliente y de `cacheComponents`.

1. **Constantes y utilidades.** `constants.ts` (colores y piezas del retro, incluida la N) y `utils.ts` (`rotateCW`, `createBoard`). Verificación: `npm run build`.
2. **Entidades.** `entities.ts` con `Piece` y `Board` (`collide`, `merge`, `clearLines`, `ghostY`) sin globales. `draw` recibe el contexto. Verificación: `npm run lint`.
3. **Entrada.** `input.ts`: listeners en `window` solo entre `attach/detach` y con `active`. `←`, `→` y `↓` reciben también las repeticiones del sistema (como el original); `↑`/`X`, `Espacio` se disparan una vez por pulsación. `preventDefault` solo en flechas y Espacio y solo con el motor activo. Verificación: lint y build.
4. **Motor.** `engine.ts` con `TetrisGame`: `spawn`, `lockPiece`, `clearLines`, soft/hard drop, nivel, combo, bucle con `dropAccum` y tope de `dt`, dibujo (tablero, rejilla, fantasma, pieza, panel con LÍNEAS, SIGUIENTE y COMBO) sobre fondo `#000`. Sin overlays ni reinicio con tecla. `onChange` solo si el snapshot cambia; `onGameOver` una vez. Verificación: build; el motor no importa React.
5. **Componente canvas.** `components/tetris-canvas.tsx` con el mismo ciclo de vida que `AsteroidsCanvas` (motor en `useEffect`, callbacks por ref, `runKey`, `paused`, `stopped`, `startLevel` leído al iniciar y reiniciar). Verificación: en dev, entrar y salir de la ruta no deja listeners ni rAF; sin duplicados con Strict Mode.
6. **Registro de motores.** Crear `lib/games/registry.ts`, adaptar `AsteroidsCanvas` al contrato `GameCanvasProps` (ignora `startLevel`, emite `GameSnapshot`) y registrar `rocas` y `tetris`. Verificación: `/games/rocas/play` sigue jugable y sin cambios visibles.
7. **Reproductor.** En `components/game-player.tsx`: sustituir `REAL_GAME_ID` por `REAL_GAMES[game.id]`; renderizar `Canvas`; mostrar Vidas y Nivel solo si hay valor; mostrar la leyenda `controls`; añadir el selector − N + de nivel inicial en el overlay de pausa y en el modal de fin cuando `startLevel` esté definido; el valor se pasa al canvas y se aplica en `restart`. Atajo `P`/`Esc` y aviso de teclado para cualquier juego del registro. Verificación: `/games/tetris/play` jugable de principio a fin; los 7 juegos simulados sin cambios.
8. **Estilos.** En `app/globals.css`: `.tetris-canvas` (igual que `.asteroids-canvas`), `.cover-tetris` y estilos del selector de nivel. Verificación: a 390 px se ve el aviso y no hay scroll horizontal.
9. **Catálogo y migración.** Añadir `tetris` al final de `GAMES` y crear `supabase/migrations/0004_add_tetris_game.sql` con el `insert`; aplicarla con `apply_migration`. Verificación: `execute_sql` devuelve la fila en `games`; `/games/tetris` muestra el texto y el estado vacío del ranking; el Salón tiene la pestaña TETRIS.
10. **Documentación.** Actualizar `CLAUDE.md` (registro de motores, juegos reales: rocas y tetris) y `README.md` si procede. Verificación: coherencia con el código.
11. **Revisión final.** Recorrer los criterios en desarrollo (Chrome o Playwright; capturas en `.playwright-screenshots/`), `npm run lint` y `npm run build`.

Cada paso deja la app arrancable con `npm run dev`.

---

## Criterios de aceptación

- [ ] `npm run lint` termina sin errores ni warnings.
- [ ] `npm run build` termina sin errores.
- [ ] Existen `lib/games/tetris/{engine,entities,input,constants,types,utils}.ts`, `components/tetris-canvas.tsx` y `lib/games/registry.ts`; ningún archivo de `lib/games/tetris/` importa `react`.
- [ ] En `/games/tetris/play` aparece un canvas de 800×600 lógicos dentro del marco CRT, fondo negro, sin estirarse, y la arena simulada (`game-arena`) no se muestra.
- [ ] El tablero es de 10×20 y salen las 8 piezas (I, O, T, S, Z, J, L y la N con hueco) con los colores del original.
- [ ] `←`/`→` mueven (también manteniendo la tecla), `↓` baja una fila y suma 1, `↑` y `X` rotan con _wall kicks_, `Espacio` deja caer y suma 2 por celda; mantener `Espacio` o `↑` no repite la acción.
- [ ] Se dibuja la pieza fantasma (alpha 0,2) y la siguiente pieza en el panel del canvas.
- [ ] 1, 2, 3 y 4 líneas suman 100, 300, 500 y 800 multiplicado por el nivel vigente al limpiar.
- [ ] El nivel sube cada 10 líneas **sobre el nivel inicial** (`startLevel + floor(líneas/10)`) y la caída se acelera según `max(100, 1000 − (nivel−1)×90)` ms.
- [ ] El panel del canvas muestra LÍNEAS, SIGUIENTE y COMBO (actual y máximo, con la regla del original: limpiezas consecutivas).
- [ ] El HUD de la plataforma muestra puntuación y nivel reales y **no** muestra Vidas en Tetris; el HUD de `rocas` conserva Vidas y Nivel. El canvas no dibuja puntuación ni nivel propios.
- [ ] Si la pieza recién generada colisiona, se abre automáticamente el modal «FIN DEL JUEGO» con la puntuación final y `onGameOver` se dispara una sola vez.
- [ ] El botón FIN detiene el juego y abre el modal con la puntuación actual.
- [ ] PAUSA y la tecla `P`/`Esc` congelan la caída y las entradas; REANUDAR continúa sin que la pieza salte varias filas.
- [ ] El selector de nivel inicial (1–15) aparece en el overlay de pausa y en el modal de fin; JUGAR DE NUEVO empieza en el nivel elegido (HUD y velocidad); la primera partida empieza en 1.
- [ ] Con el modal abierto, escribir espacios en el campo de nombre funciona y no deja caer piezas; con el juego activo, flechas y Espacio no desplazan la página.
- [ ] «GUARDAR PUNTUACIÓN» inserta una fila en `scores` con `game_id = 'tetris'`, el nombre del modal y la puntuación final, con `is_seed = false`, y añade la entrada a `av_scores`.
- [ ] Pulsar «GUARDAR PUNTUACIÓN» dos veces seguidas inserta una sola fila.
- [ ] La puntuación guardada aparece en `/games/tetris` y en la pestaña TETRIS de `/hall-of-fame` tras recargar.
- [ ] Antes de la primera puntuación, `/games/tetris` y la pestaña TETRIS muestran el estado vacío sin errores, y la tarjeta del juego muestra `best` 0 y `plays` 0 sin romper el diseño.
- [ ] `games` y `lib/games.ts` coinciden en `id`, `title`, `short`, `long`, `cat`, `cover`, `color`, `best` y `plays` para `tetris`; `caida` sigue como juego simulado y sin cambios.
- [ ] La portada de la home sigue mostrando las mismas 6 tarjetas; `/library` lista Tetris; la fila de pestañas del Salón no desborda a 1440 ni a 390 px.
- [ ] Al salir de `/games/tetris/play` y volver hay un único bucle activo (la caída no va más rápida) y los listeners se retiran; con Strict Mode no se duplican.
- [ ] A 390 px se muestra el aviso «requiere teclado» y la página no tiene scroll horizontal.
- [ ] `/games/rocas/play` sigue siendo jugable sin regresiones y los otros 7 juegos conservan la simulación.
- [ ] `references/started-games/03-tetris/` queda sin cambios (`git status` no lo muestra).
- [ ] La consola no muestra errores en `/games/tetris`, `/games/tetris/play` y `/hall-of-fame` en escritorio (1440 px) ni al recargar.

---

## Decisiones tomadas y descartadas

- **Sí:** entrada nueva `tetris` (PUZZLE, cyan) en `lib/games.ts` y `games`. **No:** reemplazar `caida`; el usuario prefirió conservarla. **Consecuencia aceptada:** quedan dos juegos de bloques en el catálogo, uno simulado y otro real, hasta que otra spec decida qué hacer con `caida`.
- **Sí:** `tetris` va al final de `GAMES`. **No:** insertarlo antes; cambiaría las 6 tarjetas de la portada (`GAMES.slice(0, 6)`).
- **Sí:** conservar la pieza N (tuerca) y 8 piezas. **No:** quitarla por el README; el código manda y el texto del catálogo la menciona.
- **Sí:** ranking vacío, `best = 0`, `plays = '0'`. **No:** inventar puntuaciones; el estado vacío ya está contemplado en la SPEC 04.
- **Sí:** crear el registro de motores ahora (segundo juego real). **No:** otro `if (game.id === "tetris")` en `GamePlayer`; la SPEC 03 pidió generalizar en este punto.
- **Sí:** canvas lógico 800×600 con el tablero centrado y el panel dibujado en el canvas. **No:** cambiar el `aspect-ratio` del `crt-screen`, ni un canvas 300×600 estirado por el CSS actual.
- **Sí:** LÍNEAS, SIGUIENTE y COMBO dentro del canvas; puntuación y nivel en el HUD de la plataforma. **No:** duplicar puntuación en el canvas; **No:** pasar la pieza siguiente por props a React.
- **Sí:** nivel inicial elegible en el overlay de pausa y en el modal de fin, aplicado en la siguiente partida. **No:** una pantalla de inicio en el canvas, ni cambiar el nivel durante la partida. La primera partida empieza en 1 porque el reproductor arranca al montar.
- **Sí (corrección del original):** nivel = `startLevel + floor(líneas/10)`. El original hace `floor(líneas/10) + 1`, de modo que con nivel inicial 5 el primer clear lo bajaba a 1; sin la corrección el selector no serviría. Es el único cambio de regla.
- **Sí (desviación mínima):** Espacio y rotación una vez por pulsación; `←`, `→` y `↓` conservan el auto-repeat del sistema. **No:** DAS/ARR propios. En el original mantener Espacio dejaba caer también las piezas siguientes.
- **Sí:** combo mostrado solo en el panel. **No:** guardarlo en el ranking ni usarlo en la puntuación.
- **Sí:** aspecto «retro» (colores del original) sobre `#000` con rejilla tenue. **No:** skins ni tema claro; **No:** recolorear con los acentos de la plataforma.
- **Sí:** guardado y ranking de la plataforma (`submitScore`, `av_scores`). **No:** portar `tetris_records`.
- **Sí:** sin controles táctiles, con el aviso existente.
- **Nota:** los nombres de archivos y de `registry.ts` son propuestas de esta spec.

---

## Riesgos identificados

| Riesgo                                                                                | Mitigación                                                                              |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Strict Mode duplica bucle o listeners                                                 | `destroy()` idempotente, `attach` idempotente, comprobación manual en dev               |
| rAF o listeners siguen activos tras salir de la ruta                                  | `destroy()` en el cleanup; verificar navegando fuera y dentro                           |
| Salto de caída al reanudar                                                            | `resume()` reinicia `lastTime` y `dropAccum`; tope de `dt`                              |
| `preventDefault` en Espacio rompe el campo de nombre del modal                        | Solo con el motor activo; `stopped` al abrir el modal                                   |
| El auto-repeat del sistema no llega con el motor «inactivo» o con el foco en un botón | Escuchar en `window`; vaciar teclas en `blur` y al pausar                               |
| Cambiar `GamePlayer` y `AsteroidsCanvas` rompe `rocas`                                | Paso propio de registro con comprobación de regresión de `rocas` antes de añadir Tetris |
| `best = 0` o `plays = "0"` se ve raro en tarjetas y cabeceras                         | Criterio de aceptación explícito; ajustar el formato si hace falta                      |
| Una novena pestaña desborda el Salón de la Fama                                       | Criterio de aceptación a 1440 y 390 px                                                  |
| Catálogo desincronizado entre `lib/games.ts` y `games`                                | Mismo cambio en ambos y migración nueva (nunca editar las aplicadas)                    |
| `cacheComponents` y acceso a `canvas`/`window` en el render                           | Todo el DOM dentro de `useEffect`; canvas en componente `"use client"`                  |
| Borroso al escalar el canvas en pantallas HiDPI                                       | Aceptado, como en la SPEC 03                                                            |
| Next.js 16 difiere de lo conocido                                                     | Leer `node_modules/next/dist/docs/` antes de escribir código                            |

---

## Qué **no** está en esta spec

- _Skins_, tema claro/oscuro, records locales y menú de pausa del original.
- Controles táctiles y sonido.
- Reglas nuevas: _hold_, bolsa de 7, SRS, DAS/ARR, _lock delay_, puntuación por T-spin.
- Guardar líneas o combo en el ranking, `best` y `plays` calculados.
- Puntuaciones sembradas para `tetris`.
- Qué hacer con la entrada simulada `caida`.
- Auth, rate limit, anticheat.
- Tests automatizados.

Cada uno de ellos, si se aborda, va en su propia spec.
