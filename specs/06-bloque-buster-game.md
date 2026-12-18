# SPEC 06 — Bloque Buster (Arkanoid): motor real y leaderboard (`bloque-buster`)

> **Estado:** Aprobado
> **Depende de:** SPEC 03, SPEC 04, SPEC 05
> **Fecha:** 2026-12-18
> **Objetivo:** Portar `references/started-games/04-arkanoid/` a un motor TypeScript montado en `/games/bloque-buster/play`, reemplazando la entrada simulada `bloque-buster`, con HUD (puntuación, vidas y nivel), nivel inicial elegible, fin de partida y leaderboard reales.

---

## Por qué existe esta spec

Es el tercer juego real tras Asteroides (SPEC 03) y Tetris (SPEC 05). El registro de motores `lib/games/registry.ts` ya existe (lo creó la SPEC 05), así que aquí solo se añade una entrada. A diferencia de Tetris, el juego **reemplaza** una entrada simulada afín del catálogo (`bloque-buster`, ARCADE, cyan, `cover-bricks`): se conservan `id`, portada y `plays`, y se evita tener dos juegos de ladrillos.

Estado actual del repo:

- `lib/games/registry.ts` registra `rocas` y `tetris` (`Canvas`, `controls`, `startLevel?`). `GamePlayer` ya oculta Vidas/Nivel si el snapshot no los trae y muestra el selector − N + cuando `startLevel` está definido (overlay de pausa y modal de fin).
- `.crt-screen` tiene `aspect-ratio: 4 / 3`; el canvas del juego (800×600) encaja sin cambios.
- `bloque-buster` en `lib/games.ts` y en `games` es una simulación (puntuación aleatoria). La tabla `scores` tiene 22 filas sembradas (`is_seed = true`) para este `id` y `best = 28450`.
- No existe `public/games/`.

Referencia (`game.js`, 268 líneas; `levels.js`; `assets/spritesheet.js`): globales, `document.getElementById('game')`, listeners en `document` y en el canvas, `requestAnimationFrame` a nivel de módulo, `new Audio(...)`. Inventario de portado:

- Resolución lógica 800×600. Paleta 81×14 en `y = 560`, velocidad 400 px/s; pelota 16×16 con `vx = 200·k`, `vy = −300·k` (`k` = velocidad del nivel). Bloques de 64×24 en una rejilla 10×6 con origen `(80, 80)`.
- 5 niveles (`LEVELS`): parrilla completa (60 bloques), pirámide (40), tablero de ajedrez (30), filas con huecos (39) y marco + cruz (39) = **208 bloques**. Velocidades ×1.00, ×1.10, ×1.21, ×1.33, ×1.46.
- Puntuación: 10 por bloque; la puntuación se acumula entre niveles. 3 vidas. Máximo real: **2.080 puntos** partiendo del nivel 1.
- Pelota: rebota en paredes izquierda, derecha y techo; rebota en la paleta (solo si `vy > 0`, con tolerancia de 8 px) invirtiendo `vy`, sin efecto de ángulo; con un bloque invierte solo `vy` y rompe **un único bloque por frame**. Al caer por debajo del campo se pierde una vida y la pelota se recoloca sobre la paleta y **sale inmediatamente** (no hay saque manual). La paleta no se recoloca al perder una vida ni al cambiar de nivel.
- Explosión de 150 ms (4 frames del spritesheet) al romper un bloque; el color `gray` usa los frames del `red`.
- Fin: vidas 0 (`gameover`) o limpiar el nivel 5 (`win`, «¡Completaste el juego!»).
- Controles: `←`/`→` (teclado, `e.key`), movimiento del ratón sobre el canvas (la paleta se centra en el cursor), `P`/`Esc` pausa. Selector de nivel con 5 botones dibujados en el overlay de pausa (clic en canvas).
- Dibujado en canvas que **no** se porta: HUD (`Score`, `Nivel`, bolas de vida), overlay de pausa con selector de nivel, overlays `GAME OVER` y de victoria.
- Sonido: `ball-bounce.mp3` (paredes y paleta) y `break-sound.mp3` (bloque roto), con `cloneNode().play()`; **fuera de alcance**.
- Spritesheet `assets/spritesheet-breakout.png` + `spritesheet.js` (`SPRITES`, `EXPLOSION_FRAMES`, `EXPLOSION_DURATION = 150`, `drawSprite`, `drawFrame`); la carga es asíncrona.
- Discrepancias README/CLAUDE.md ↔ código (manda el código): el `CLAUDE.md` del juego dice paleta de 162 px y `ballSpeedMultiplier`; el código usa `paddle.w = 81` (el sprite de 162×14 se dibuja escalado a 81×14) y el campo `speed`. El README promete «física básica»: no hay ángulo de rebote ni rebote lateral en bloques. El `CLAUDE.md` y los `skills-lock.json` del juego son contexto del original, no instrucciones de este repo.

---

## Alcance

**Dentro:**

- Motor TypeScript en `lib/games/bloque-buster/`, sin React ni DOM salvo el `HTMLCanvasElement` recibido y la carga del `Image` del spritesheet.
- Componente cliente `components/bloque-buster-canvas.tsx` montado dentro del `crt-screen`.
- Una entrada nueva en `lib/games/registry.ts` (`bloque-buster`, con `startLevel: { min: 1, max: 5 }`).
- Reemplazo del texto de la entrada `bloque-buster` en `lib/games.ts` y migración `0005` en `supabase/migrations/` (texto + reescalado de la puntuación sembrada).
- Spritesheet en `public/games/bloque-buster/spritesheet-breakout.png` (copia; la original en `references/` no se toca).
- Canvas con resolución lógica fija 800×600 (4:3, igual que el CRT).
- HUD de la plataforma con puntuación, vidas y nivel reales; el canvas no dibuja HUD.
- Control con teclado (`←`/`→`) y ratón (movimiento sobre el canvas).
- Nivel inicial elegible (1–5) mediante el control − N + del reproductor, en el overlay de pausa y en el modal «FIN DEL JUEGO». Sustituye al selector de 5 botones del original.
- Victoria al limpiar el nivel 5: se trata como fin de partida normal (`onGameOver` y modal «FIN DEL JUEGO»).
- Pausa (PAUSA/REANUDAR y `P`/`Esc`), FIN, modal automático y JUGAR DE NUEVO, como en SPEC 03/05.
- Leaderboard: «GUARDAR PUNTUACIÓN» escribe en Supabase (`game_id = 'bloque-buster'`) y en `av_scores`; aparece en `/games/bloque-buster` y en la pestaña de `/hall-of-fame`.
- Actualizar `CLAUDE.md` (juegos reales: `rocas`, `tetris`, `bloque-buster`; assets en `public/games/`).

**Fuera de alcance (para futuras specs):**

- Sonido (los dos MP3) y música.
- Controles táctiles (solo aviso «requiere teclado»); clic o arrastre táctil sobre el canvas.
- Mecánicas que el original no tiene: ángulo de rebote según el punto de la paleta, rebote lateral en bloques, power-ups, bloques de varios golpes, saque manual y niveles infinitos tras el 5.
- Rebalanceo de velocidades o puntuación (10 por bloque se mantiene).
- Ajustar la puntuación por el nivel inicial elegido (empezar en el nivel 5 da como máximo 390 puntos; se acepta, como el selector de Tetris).
- Rediseño visual: el aspecto es el del spritesheet original sobre `#000`.
- Supabase Auth, rate limit y anticheat (siguen como en la SPEC 04).
- Modificar `references/started-games/04-arkanoid/` (queda intacta).
- Tests automatizados.

---

## Modelo de datos

Sin tablas ni columnas nuevas, ni `GRANT` nuevos. La migración `0005` actualiza una fila de `games` y reemplaza únicamente las filas sembradas de `scores` de este juego.

Archivos propuestos:

```
lib/games/bloque-buster/
  constants.ts   # W, H, PADDLE_*, BALL_*, BLOCK_*, EXPLOSION_DURATION, MAX_DT, START_LEVEL_MIN/MAX, SPRITES, EXPLOSION_FRAMES
  levels.ts      # LEVELS (5 niveles: speed + blocks[]), construidos como en levels.js
  utils.ts       # collideAABB, clamp
  entities.ts    # Paddle, Ball, Block, Explosion (update/draw reciben ctx y el spritesheet)
  input.ts       # Input propio: teclado ←/→ + mousemove sobre el canvas (a coordenadas lógicas)
  types.ts       # BloqueBusterSnapshot, BloqueBusterCallbacks, BloqueBusterOptions
  engine.ts      # clase BloqueBusterGame
components/bloque-buster-canvas.tsx
public/games/bloque-buster/spritesheet-breakout.png
```

Contrato del motor:

```ts
export interface BloqueBusterSnapshot {
  score: number;
  lives: number; // 3..0
  level: number; // 1..5
}

export interface BloqueBusterCallbacks {
  onChange: (s: BloqueBusterSnapshot) => void; // al cambiar score, lives o level (y al iniciar)
  onGameOver: (finalScore: number) => void; // una sola vez: 0 vidas o nivel 5 limpiado
}

export interface BloqueBusterOptions {
  startLevel: number; // 1..5
}

export class BloqueBusterGame {
  constructor(canvas: HTMLCanvasElement, cb: BloqueBusterCallbacks);
  start(opts: BloqueBusterOptions): void;
  restart(opts: BloqueBusterOptions): void;
  pause(): void;
  resume(): void; // reinicia lastTime: sin salto de dt
  stop(): void; // sin onGameOver (botón FIN o modal abierto)
  destroy(): void; // idempotente: cancela rAF, quita listeners y descarta la carga pendiente del spritesheet
}
```

`BloqueBusterSnapshot` es asignable a `GameSnapshot` (`lives` y `level` presentes, por lo que el HUD los muestra).

Entrada del registro:

```ts
"bloque-buster": {
  Canvas: BloqueBusterCanvas,
  controls: "← → / RATÓN MOVER · P / ESC PAUSA",
  startLevel: { min: START_LEVEL_MIN, max: START_LEVEL_MAX }, // 1..5
}
```

Constantes portadas sin cambios: `PADDLE_SPEED = 400`, paleta 81×14 en `y = 560`, pelota 16×16, `BASE_BALL_VX = 200`, `BASE_BALL_VY = −300`, bloques 64×24 con origen `(80, 80)`, `EXPLOSION_DURATION = 150`, tabla de 5 niveles (`speed`: 1.00, 1.10, 1.21, 1.33, 1.46) y tolerancia de 8 px en el rebote contra la paleta. Se añade un tope de `dt` (`MAX_DT = 0.05 s`, como en Asteroides) que el original no tiene.

Convenciones:

- Origen de coordenadas arriba a la izquierda; la posición del ratón se convierte con `canvas.width / rect.width`, como el original.
- El juego empieza en `startLevel` con 3 vidas y 0 puntos; al limpiar un nivel pasa al siguiente conservando puntuación y vidas, y tras el nivel 5 llama a `onGameOver`.
- Si el spritesheet no carga, el motor registra el error y dibuja bloques, paleta y pelota como rectángulos de color (sin lanzar excepción ni bloquear la partida).
- La puntuación es un entero ≥ 0 (cabe en `scores.score`, validado por `lib/score-input.ts`; sin cambios).

Base de datos (migración `supabase/migrations/0005_update_bloque_buster_game.sql`, aplicada con `apply_migration`):

```sql
update public.games
set short = 'Rebota la pelota y destruye muros de neón.',
    long  = '<long>',
    best  = <best>
where id = 'bloque-buster';

delete from public.scores where game_id = 'bloque-buster' and is_seed = true;

insert into public.scores (game_id, name, score, is_seed, created_at) values
  -- 22 filas sembradas con puntuaciones alcanzables (<= 2.080), mismos nombres y fechas de 2026
  ('bloque-buster', '<NOMBRE>', <score>, true, '<fecha>');
```

El borrado se limita a `is_seed = true`: nunca toca puntuaciones reales. Los nombres y fechas pueden reutilizarse de `0002`; las puntuaciones se reescalan a valores múltiplos de 10 entre 40 y 1.980 (el máximo real, 2.080, queda por encima de la primera sembrada para que sea alcanzable el puesto 1). `best` pasa a coincidir con la primera sembrada en `lib/games.ts` y en `games`.

Texto del catálogo (se ajusta al revisar la spec):

- `short` (sin cambios): «Rebota la pelota y destruye muros de neón.»
- `long`: «Mueve la paleta con las flechas o con el ratón, rebota la pelota y rompe todos los bloques de cinco niveles con patrones distintos: parrilla, pirámide, ajedrez, huecos y marco con cruz. La pelota se acelera con cada nivel y tienes tres vidas.»

---

## Plan de implementación

Antes de escribir código, leer en `node_modules/next/dist/docs/` las guías de componentes cliente, de assets estáticos (`public/`) y de `cacheComponents`.

1. **Constantes, niveles y utilidades.** `constants.ts` (incluye `SPRITES` y `EXPLOSION_FRAMES`), `levels.ts` (misma generación que `levels.js`; comprobar 60/40/30/39/39 bloques) y `utils.ts`. Verificación: `npm run build`.
2. **Entidades.** `entities.ts` con `Paddle`, `Ball`, `Block` y `Explosion`, sin globales; `draw` recibe `ctx` y el spritesheet (o `null` para el respaldo de rectángulos). Verificación: `npm run lint`.
3. **Entrada.** `input.ts`: `keydown`/`keyup` de `←`/`→` en `window` y `mousemove` en el canvas, solo entre `attach/detach` y con `active`. `preventDefault` solo en `←`/`→` y solo con el motor activo; las teclas se vacían en `blur` y al pausar. Verificación: lint y build.
4. **Spritesheet.** Copiar `references/started-games/04-arkanoid/assets/spritesheet-breakout.png` a `public/games/bloque-buster/` (copia, no mover). Verificación: `GET /games/bloque-buster/spritesheet-breakout.png` devuelve 200 con `npm run dev`.
5. **Motor.** `engine.ts` con `BloqueBusterGame`: carga asíncrona del `Image` con manejo de error y bandera de destruido, `loadLevel`, paleta, pelota, colisiones (un bloque por frame, rebote solo en `vy`), explosiones, pérdida de vida, avance de nivel, fin de partida y dibujo sobre fondo `#000`. Sin HUD, sin overlays de pausa/game over/victoria, sin selector de nivel ni sonido. `onChange` solo si el snapshot cambia; `onGameOver` una sola vez. Verificación: build; el motor no importa React.
6. **Componente canvas.** `components/bloque-buster-canvas.tsx` con el mismo ciclo de vida que `TetrisCanvas` (motor en `useEffect`, callbacks por ref, `runKey`, `paused`, `stopped`, `startLevel` leído al iniciar y reiniciar). Verificación: en dev, entrar y salir de la ruta no deja listeners ni rAF; sin duplicados con Strict Mode.
7. **Registro e integración.** Añadir `bloque-buster` a `lib/games/registry.ts` (`controls` y `startLevel`). Verificación: `/games/bloque-buster/play` jugable de principio a fin con HUD de puntuación, vidas y nivel; `rocas`, `tetris` y los otros 6 simulados sin cambios.
8. **Estilos.** En `app/globals.css` (aplicar con un script, ver aviso del formateador en `CLAUDE.md`): `.bloque-buster-canvas` (igual que `.asteroids-canvas`/`.tetris-canvas`). No hay clase `cover-*` nueva. Verificación: a 390 px, aviso visible y sin scroll horizontal.
9. **Catálogo y migración.** Actualizar `long` y `best` de `bloque-buster` en `lib/games.ts` y crear `supabase/migrations/0005_update_bloque_buster_game.sql`; aplicarla con `apply_migration`. Antes de escribirla, consultar con `execute_sql` las 22 filas sembradas para conservar nombres y fechas. Verificación: `execute_sql` muestra el texto nuevo, `best` y que todas las filas `is_seed = true` de `bloque-buster` tienen `score <= 2080`; `/games/bloque-buster` muestra el texto y el ranking nuevos.
10. **Documentación.** Actualizar `CLAUDE.md` (juegos reales, `public/games/<id>/`). Verificación: coherencia con el código.
11. **Revisión final.** Recorrer los criterios en desarrollo (Chrome o Playwright; capturas en `.playwright-screenshots/`), ejecutar `npm run lint` y `npm run build`.

Cada paso deja la app arrancable con `npm run dev`.

---

## Criterios de aceptación

Estándar:

- [ ] `npm run lint` termina sin errores ni warnings.
- [ ] `npm run build` termina sin errores.
- [ ] Existen `lib/games/bloque-buster/{engine,entities,input,constants,types,levels,utils}.ts` y `components/bloque-buster-canvas.tsx`; ningún archivo de `lib/games/bloque-buster/` importa `react`.
- [ ] En `/games/bloque-buster/play` aparece el canvas de 800×600 lógicos dentro del marco CRT, fondo negro, sin estirarse, y la arena simulada (`game-arena`) no se muestra.
- [ ] El HUD de la plataforma muestra puntuación, vidas y nivel reales y el canvas no dibuja HUD propio.
- [ ] Al terminar la partida se abre automáticamente el modal «FIN DEL JUEGO» con la puntuación final, y `onGameOver` se dispara una sola vez.
- [ ] El botón FIN detiene el juego y abre el modal con la puntuación actual.
- [ ] PAUSA y la tecla `P`/`Esc` congelan el juego; REANUDAR continúa sin saltos de la pelota.
- [ ] Con el modal abierto, escribir espacios en el campo de nombre funciona y no afecta al juego; con el juego activo, `←`/`→` no desplazan la página.
- [ ] JUGAR DE NUEVO inicia una partida nueva (puntuación 0, 3 vidas, bloques completos del nivel elegido); VOLVER AL VAULT lleva a `/library`.
- [ ] Al salir de `/games/bloque-buster/play` y volver hay un único bucle activo (la pelota no va más rápida) y los listeners se retiran; con Strict Mode no se duplican.
- [ ] A 390 px se muestra el aviso «requiere teclado» y no hay scroll horizontal.
- [ ] «GUARDAR PUNTUACIÓN» inserta una fila en `scores` con `game_id = 'bloque-buster'`, el nombre del modal y la puntuación final, con `is_seed = false`, y añade la entrada a `av_scores`.
- [ ] La puntuación guardada aparece en `/games/bloque-buster` y en la pestaña de `bloque-buster` de `/hall-of-fame` tras recargar, si entra en el top.
- [ ] Pulsar «GUARDAR PUNTUACIÓN» dos veces seguidas inserta una sola fila.
- [ ] `games` y `lib/games.ts` tienen el mismo `id`, `title`, `short`, `long`, `cat`, `cover`, `color` y `best` para `bloque-buster`.
- [ ] `/games/bloque-buster` muestra el texto nuevo (sin «nave-paleta», «núcleo de plasma» ni «patrones imposibles»).
- [ ] `rocas`, `tetris` y los otros 6 juegos simulados se comportan como antes.
- [ ] `references/started-games/` queda sin cambios (`git status` no lo muestra).
- [ ] La consola del navegador no muestra errores en `/games/bloque-buster`, `/games/bloque-buster/play` y `/hall-of-fame` en escritorio (1440 px) ni al recargar.

Específicos de Bloque Buster:

- [ ] `←`/`→` mueven la paleta a 400 px/s dentro de 0..(800 − 81); mover el ratón sobre el canvas centra la paleta en el cursor, también con el canvas escalado por CSS; con el juego en pausa o detenido el ratón no la mueve.
- [ ] Las 5 mallas de bloques coinciden con las del original: 60, 40, 30, 39 y 39 bloques, con sus colores por fila y celda.
- [ ] Cada bloque roto suma 10; se rompe como máximo un bloque por frame, invierte solo `vy` y muestra la explosión de 4 frames durante 150 ms (el gris usa los del rojo).
- [ ] La pelota rebota en las paredes izquierda, derecha y techo, y en la paleta solo si desciende, sin cambiar el ángulo.
- [ ] La pelota empieza sobre la paleta con velocidad `(200·k, −300·k)` y `k` = 1.00, 1.10, 1.21, 1.33 y 1.46 según el nivel vigente.
- [ ] Si la pelota cae por debajo del campo se pierde una vida (HUD: 3 → 2 → 1 → 0), la pelota vuelve sobre la paleta con la velocidad del nivel y, con 0 vidas, se abre el modal.
- [ ] Al limpiar un nivel se carga el siguiente (HUD de nivel +1) conservando puntuación y vidas.
- [ ] Al limpiar el nivel 5 se dispara `onGameOver` una vez con la puntuación final y se abre el modal; el canvas no dibuja «¡Completaste el juego!».
- [ ] El selector de nivel inicial (1–5) aparece en el overlay de pausa y en el modal de fin; JUGAR DE NUEVO empieza en el nivel elegido (patrón, velocidad y HUD); la primera partida empieza en 1.
- [ ] Una partida perfecta desde el nivel 1 alcanza 2.080 puntos; todas las filas `is_seed = true` de `bloque-buster` están entre 1 y 2.080, y `best` no supera 2.080.
- [ ] Si el spritesheet no carga (p. ej. bloqueando la petición), la partida sigue siendo jugable con rectángulos de color y la consola no muestra excepciones sin capturar.
- [ ] `public/games/bloque-buster/spritesheet-breakout.png` es idéntico byte a byte al de `references/`.

---

## Decisiones tomadas y descartadas

- **Sí:** reemplazar la entrada `bloque-buster`, conservando `id`, `cover-bricks`, `plays` y la fila de `games`. **No:** crear una entrada nueva `arkanoid`; duplicaría el catálogo con dos juegos de ladrillos.
- **Sí:** reescalar los seeds de `bloque-buster` y `best` a valores alcanzables (≤ 2.080), con una migración nueva que borra y reinserta solo filas `is_seed = true`. **No:** dejar los seeds originales (hasta 288.295): ninguna partida real entraría en el Top 10. **No:** inflar la puntuación del juego para acercarse a los seeds (sería rebalanceo).
- **Sí:** mantener 10 puntos por bloque y la puntuación acumulada entre niveles. **Consecuencia aceptada:** quien empieza en el nivel 5 puntúa como máximo 390; el ranking no distingue nivel inicial (igual que Tetris).
- **Sí:** victoria al limpiar el nivel 5 = fin de partida con modal. **No:** conservar el overlay «¡Completaste el juego!» del canvas ni un bucle infinito de niveles.
- **Sí:** selector de nivel inicial de la plataforma (1–5, − N +) en pausa y en el modal de fin. **No:** portar los 5 botones dibujados en el canvas ni el salto de nivel en mitad de la partida.
- **Sí:** teclado y ratón. **No:** solo teclado; el ratón es parte del control original.
- **Sí:** sprites del spritesheet original servidos desde `public/games/bloque-buster/`, con respaldo de rectángulos si falla la carga. **No:** dibujar solo con figuras; se pierde el aspecto original. **No:** sonido en esta spec (los MP3 se quedan sin copiar).
- **Sí:** motor TypeScript sin React con callbacks. **No:** copiar `game.js` en un `useEffect` ni iframe del `index.html` (no comunica puntuación, pausa ni guardado).
- **Sí:** HUD y modal de la plataforma. **No:** conservar el HUD, el overlay de pausa ni los de game over/victoria del canvas.
- **Sí:** aspecto original sobre `#000`. **No:** recolorear con los acentos de la plataforma.
- **Sí:** tope de `dt` (`MAX_DT`) y pausa de la plataforma. **No:** conservar `isPaused` ni la pausa propia del original, que no limita `dt`.
- **Sí:** sin controles táctiles, con el aviso existente. **No:** botones virtuales ni arrastre táctil (otra spec).
- **Sí:** el ranking usa `submitScore` y `lib/scores.ts` sin cambios. **No:** tocar el leaderboard (SPEC 04).
- **Nota:** el código manda sobre el README/CLAUDE.md del juego: paleta de 81 px (no 162), sin física de ángulo, sin saque manual.
- **Nota:** los nombres de archivos son una propuesta de esta spec.

---

## Riesgos identificados

| Riesgo                                                                 | Mitigación                                                                                   |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Strict Mode duplica bucle o listeners                                  | `destroy()` idempotente, `attach` idempotente, comprobación manual en dev                    |
| rAF o listeners siguen activos tras salir de la ruta                   | `destroy()` en el cleanup; verificar navegando fuera y dentro                                |
| Salto de `dt` al reanudar (la pelota atraviesa la paleta o un bloque)  | `resume()` reinicia `lastTime`; tope de `dt` de 0,05 s                                       |
| Túnel de la pelota a velocidad alta (nivel 5, ≈ 440 px/s)              | Con `dt ≤ 0,05` el desplazamiento máximo (≈ 22 px) es menor que el alto de un bloque (24 px) |
| La carga asíncrona del spritesheet termina tras `destroy()` o falla    | Bandera de destruido; en `onerror` se usa el respaldo de rectángulos; sin excepciones        |
| Ratón escalado por CSS o con el canvas fuera de pantalla               | Convertir con `canvas.width / rect.width`; ignorar eventos sin motor activo                  |
| `preventDefault` en flechas rompe el campo de nombre del modal         | Solo con el motor activo; `stopped` al abrir el modal                                        |
| Doble `onGameOver` (última bola y último bloque en el mismo frame)     | Bandera de un disparo; el estado de fin corta `update`                                       |
| Seeds reescalados desordenan la fecha/orden esperado en la UI          | Conservar nombres y fechas; solo cambia `score`; verificar `/games/bloque-buster`            |
| La migración borra puntuaciones reales por error                       | `where is_seed = true` obligatorio; consultar y mostrar las filas antes de aplicar           |
| `cacheComponents` y acceso a `canvas`/`window`/`Image` en el render    | Todo el DOM dentro de `useEffect`; canvas en componente `"use client"`                       |
| Borroso al escalar el canvas en pantallas HiDPI                        | Aceptado, como en SPEC 03 y 05                                                               |
| Catálogo desincronizado entre `lib/games.ts` y `games`                 | Mismo cambio en ambos y migración nueva (nunca editar las aplicadas)                         |
| Editar `app/globals.css` con `Edit`/`Write` reformatea todo el archivo | Aplicar el cambio con un script (ver `CLAUDE.md`)                                            |
| Next.js 16 difiere de lo conocido                                      | Leer `node_modules/next/dist/docs/` antes de escribir código                                 |

---

## Qué **no** está en esta spec

- Sonido y música (`ball-bounce.mp3`, `break-sound.mp3`).
- Controles táctiles y soporte móvil real.
- Mecánicas nuevas: ángulo de rebote, power-ups, bloques de varios golpes, saque manual, niveles tras el 5.
- Rebalanceo de velocidad o puntuación, puntuación según el nivel inicial.
- Rediseño visual del juego o de su portada (`cover-bricks` no cambia).
- Auth, rate limit, anticheat y puntuaciones calculadas (`best`, `plays`).
- Tests automatizados.

Cada uno de ellos, si se aborda, va en su propia spec.
