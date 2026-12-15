# SPEC 03 — Primer juego real: Asteroides (`rocas`)

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-15
> **Objetivo:** Portar el juego de `references/started-games/02-asteroids/` a un motor TypeScript y montarlo dentro del reproductor de `/games/rocas/play`, con puntuación, vidas, nivel, pausa y fin de partida conectados al HUD y al modal de la plataforma.

---

## Por qué existe esta spec

La SPEC 01 dejó un reproductor simulado (puntuación aleatoria, arena decorativa). Este es el primer juego real y fija el patrón que seguirán Tetris y Arkanoid (`references/started-games/03-tetris`, `04-arkanoid`): un motor sin React que dibuja en un `<canvas>` y avisa a la plataforma mediante callbacks.

Estado actual del repo:

- `components/game-player.tsx` (cliente) simula la partida con un `setInterval`; el nivel se calcula como `1 + floor(score / 2500)` y las vidas son una constante (`LIVES = 3`).
- `lib/games.ts` ya contiene la entrada `rocas` (SHOOTER, color `yellow`, `cover-rocas`). Su texto menciona OVNIs, que el juego original no tiene.
- `app/games/[id]/play/page.tsx` lee `params` dentro de `<Suspense>` (por `cacheComponents`) y renderiza `<GamePlayer game={game} />`.
- El original (`game.js`, 423 líneas) usa variables globales, `document.getElementById`, listeners en `window` y un `requestAnimationFrame` iniciado a nivel de módulo. Resolución lógica 800×600, vectorial blanco sobre negro.

---

## Alcance

**Dentro:**

- Motor TypeScript del juego en `lib/games/asteroids/`, sin dependencias de React ni del DOM salvo el `HTMLCanvasElement` recibido.
- Componente cliente que monta el canvas en el `crt-screen` del reproductor y limpia listeners y `requestAnimationFrame` al desmontar.
- Reproductor: para `rocas` se usa el motor real; los otros 7 juegos conservan la simulación actual.
- HUD de la plataforma con puntuación, vidas y nivel reales del motor (se retira el HUD dibujado en canvas).
- Pausa real (botón PAUSA/REANUDAR y atajo `P` / `Esc`) sin salto de `dt` al reanudar.
- Fin de partida: al perder la última vida se abre automáticamente el modal «FIN DEL JUEGO» existente (guardar puntuación, JUGAR DE NUEVO, VOLVER AL VAULT). Se elimina el overlay «GAME OVER» y el reinicio con Espacio del original.
- Botón FIN: abre el modal con la puntuación actual y detiene el juego.
- Entrada de teclado (flechas + Espacio) con `preventDefault` solo mientras el juego está activo, sin pausa ni modal.
- Canvas con resolución lógica fija 800×600 escalado por CSS manteniendo 4:3.
- Aviso «requiere teclado» en pantallas táctiles/estrechas.
- Retocar el texto de `rocas` en `lib/games.ts` para que coincida con el juego real (sin OVNIs).
- Nota de controles visible para el jugador en el reproductor.

**Fuera de alcance (para futuras specs):**

- Controles táctiles en pantalla.
- Tetris, Arkanoid y el resto de juegos del catálogo (siguen simulados).
- Nuevas mecánicas: OVNIs, power-ups, estrella fugaz (el README del original los menciona, `game.js` no los implementa), hiperespacio, sonido o música.
- Rebalanceo de física, velocidades o puntuación: se portan tal cual.
- Cambios de estilo visual del campo de juego (se mantiene vectorial blanco sobre negro).
- Persistencia remota de puntuaciones, ranking real o Supabase; sigue `saveScore` en `localStorage` (`av_scores`).
- Modificar `references/started-games/02-asteroids/` (queda como referencia intacta).
- Tests automatizados.
- Mejor puntuación o «jugadas» dinámicas en el catálogo (`best`, `plays` siguen siendo datos sembrados).

---

## Modelo de datos

Esta spec no añade tablas ni claves de `localStorage`. Reutiliza `SavedScore` y `saveScore` de la SPEC 01. Añade solo el contrato del motor.

Archivos propuestos (alias `@/lib/games/asteroids/...`):

```
lib/games/asteroids/
  engine.ts      # clase AsteroidsGame: bucle, estado, update/draw
  entities.ts    # Bullet, Asteroid, Ship, Particle
  input.ts       # keys/justPressed + attach/detach de listeners
  constants.ts   # W, H, RADII, SPEEDS, POINTS, etc.
  types.ts       # AsteroidsCallbacks, AsteroidsSnapshot
components/
  asteroids-canvas.tsx   # "use client": monta/desmonta el motor
```

Contrato del motor:

```ts
export interface AsteroidsSnapshot {
  score: number;
  lives: number; // 0..3
  level: number; // >= 1
}

export interface AsteroidsCallbacks {
  onChange: (s: AsteroidsSnapshot) => void; // cuando cambia score, lives o level
  onGameOver: (finalScore: number) => void; // una sola vez por partida
}

export class AsteroidsGame {
  constructor(canvas: HTMLCanvasElement, cb: AsteroidsCallbacks);
  start(): void; // initGame + arranca el bucle y listeners
  restart(): void; // nueva partida (JUGAR DE NUEVO)
  pause(): void;
  resume(): void; // reinicia la referencia de tiempo: sin salto de dt
  stop(): void; // detiene el bucle sin onGameOver (botón FIN)
  destroy(): void; // cancela rAF y quita listeners
}
```

Constantes portadas sin cambios: `W=800`, `H=600`, `RADII=[0,16,30,50]`, `SPEEDS=[0,85,55,32]`, `POINTS=[0,100,50,20]` (índice = tamaño del asteroide). Nota: el README del original lista grande=20, mediano=50, pequeño=100, coherente con `POINTS[size]` del código (tamaño 3 = grande = 20).

Cambios en tipos existentes: ninguno. En `lib/games.ts` solo cambia el texto (`short`/`long`) de `rocas`.

---

## Plan de implementación

Antes de escribir código, leer en `node_modules/next/dist/docs/` las guías de componentes cliente y de `cacheComponents` (el reproductor se renderiza bajo `<Suspense>`).

1. **Constantes y utilidades.** Crear `constants.ts` y las utilidades `wrap`, `dist`, `rand`, `randInt` (en `engine.ts` o `utils.ts` junto a ellas), con tipos estrictos. Verificación: `npm run build` sin errores de tipos.
2. **Entidades.** Crear `entities.ts` portando `Bullet`, `Asteroid`, `Ship` y `Particle`. Cada `draw` recibe el `CanvasRenderingContext2D`; `Ship.update` recibe el estado de teclas en lugar de leer una variable global. Verificación: `npm run lint` sin errores ni warnings.
3. **Entrada.** Crear `input.ts` con `attach(target)`/`detach()`, mapa `keys` y `justPressed`. El `preventDefault` de flechas/Espacio solo se aplica si el motor está en estado activo (no pausado, no detenido). Verificación: lint y build.
4. **Motor.** Crear `engine.ts` con `AsteroidsGame`: `initGame`, `nextLevel`, `killShip`, `update`, `draw` y el bucle, tal cual el original salvo: sin HUD en canvas, sin overlay «GAME OVER», sin reinicio con Espacio, fondo `#000`, `onChange` al cambiar score/vidas/nivel y `onGameOver` una sola vez. `pause`/`resume` congelan `update` y reinician `lastTime`. Verificación: build sin errores; el motor no importa nada de React.
5. **Componente canvas.** Crear `components/asteroids-canvas.tsx` (`"use client"`): `<canvas width=800 height=600>` con CSS `width:100%; aspect-ratio:4/3`, instancia el motor en `useEffect`, expone control por `ref` o props (`paused`, `runKey`) y llama a `destroy()` en el cleanup. Debe sobrevivir al doble montaje de React Strict Mode sin duplicar bucles ni listeners. Verificación: en dev, entrar y salir de la ruta no deja listeners ni rAF activos.
6. **Integración en el reproductor.** Modificar `components/game-player.tsx`: si `game.id === "rocas"` renderizar el canvas dentro de `crt-screen` en lugar de `game-arena`, y alimentar `score`, `lives` y `level` del HUD desde `onChange`; los demás ids mantienen el flujo simulado sin cambios. Conectar PAUSA/REANUDAR, FIN, `onGameOver` (abre el modal) y JUGAR DE NUEVO (`restart`). Añadir el atajo `P`/`Esc` y la leyenda de controles. Verificación: `/games/rocas/play` es jugable de principio a fin.
7. **Aviso táctil y estilos.** Añadir en `app/globals.css` las reglas mínimas del canvas dentro de `crt-screen` y el aviso «requiere teclado» para `pointer: coarse` o ancho < 768 px. Verificación: a 390 px se ve el aviso y el layout no desborda.
8. **Texto del catálogo.** Actualizar `short`/`long` de `rocas` en `lib/games.ts` quitando la mención a OVNIs. Verificación: `/games/rocas` muestra el texto nuevo.
9. **Revisión final.** Recorrer la lista de criterios de aceptación a mano en desarrollo (Chrome o Playwright; capturas en `.playwright-screenshots/`) y ejecutar lint y build.

Cada paso deja la app arrancable con `npm run dev`.

---

## Criterios de aceptación

- [ ] `npm run lint` termina sin errores ni warnings.
- [ ] `npm run build` termina sin errores.
- [ ] Existen `lib/games/asteroids/engine.ts`, `entities.ts`, `input.ts`, `constants.ts`, `types.ts` y `components/asteroids-canvas.tsx`; ningún archivo de `lib/games/asteroids/` importa `react`.
- [ ] En `/games/rocas/play` aparece un canvas de 800×600 lógicos dentro del marco CRT, con fondo negro y trazos blancos, y la arena decorativa (`game-arena`) no se muestra.
- [ ] Las flechas ← → rotan la nave, ↑ propulsa y Espacio dispara, con la misma sensación que el original (mismas constantes de física).
- [ ] Destruir un asteroide grande suma 20, uno mediano 50 y uno pequeño 100; los grandes se parten en dos medianos y los medianos en dos pequeños.
- [ ] El HUD de la plataforma muestra la puntuación, las vidas (3 al inicio) y el nivel reales; el canvas no dibuja su propio HUD.
- [ ] Al chocar con un asteroide fuera del periodo de invencibilidad se pierde una vida, la nave reaparece tras 2 s con invencibilidad parpadeante y el HUD baja un corazón.
- [ ] Al destruir todos los asteroides el nivel sube en 1 y aparecen `3 + nivel` asteroides.
- [ ] Al perder la última vida se abre automáticamente el modal «FIN DEL JUEGO» con la puntuación final, y `onGameOver` se dispara una sola vez.
- [ ] «GUARDAR PUNTUACIÓN» añade una entrada con `game: "rocas"` a `av_scores`; «JUGAR DE NUEVO» inicia una partida nueva (score 0, 3 vidas, nivel 1); «VOLVER AL VAULT» lleva a `/library`.
- [ ] El botón FIN detiene el juego y abre el modal con la puntuación actual.
- [ ] PAUSA y la tecla `P`/`Esc` detienen asteroides, nave y balas; REANUDAR continúa sin saltos bruscos de posición.
- [ ] Con el modal abierto, escribir espacios en el campo de nombre funciona y no dispara la nave; con el juego activo, las flechas y Espacio no desplazan la página.
- [ ] Al salir de `/games/rocas/play` y volver, hay un único bucle activo (sin velocidad duplicada) y los listeners de teclado se retiran.
- [ ] En desarrollo con Strict Mode no se duplica el bucle ni los listeners.
- [ ] A 390 px de ancho se muestra el aviso «requiere teclado» y la página no tiene scroll horizontal.
- [ ] Los otros 7 juegos (`/games/<id>/play`) siguen mostrando la arena simulada y se comportan como antes.
- [ ] `/games/rocas` ya no menciona OVNIs.
- [ ] `references/started-games/02-asteroids/` queda sin cambios (`git status` no lo muestra).
- [ ] La consola del navegador no muestra errores en `/games/rocas/play` en escritorio (1440 px) ni al recargar.

---

## Decisiones tomadas y descartadas

- **Sí:** reutilizar la entrada `rocas` del catálogo. **No:** crear un juego nuevo `asteroids`; duplicaría el concepto y dejaría uno simulado y otro real del mismo juego.
- **Sí:** retocar el texto de `rocas` (sin OVNIs). **No:** implementar OVNIs para cumplir el texto; amplía el alcance y cambia el juego.
- **Sí:** motor TypeScript sin React con callbacks. **No:** copiar `game.js` dentro de un `useEffect` (JS sin tipos, difícil de reutilizar para Tetris y Arkanoid); **No:** reescribir como componente React puro (el bucle a 60 fps no encaja con re-renders).
- **Sí:** canvas dentro del marco CRT con el HUD React de la plataforma. **No:** conservar el HUD del canvas (duplica información); **No:** iframe del `index.html` (no comunica puntuación, pausa ni guardado).
- **Sí:** vectorial blanco original sobre negro. **No:** recolorear con los acentos de la plataforma; sería un rediseño.
- **Sí:** modal de plataforma automático al terminar la partida. **No:** overlay «GAME OVER» + Espacio para reiniciar; entraría en conflicto con el campo de nombre del modal.
- **Sí:** listeners en `window` activos solo durante el juego, `preventDefault` condicionado, atajo `P`/`Esc`. **No:** bloquear siempre Espacio y flechas.
- **Sí:** resolución lógica fija 800×600 escalada por CSS 4:3. **No:** recalcular dimensiones del mundo según el contenedor; cambiaría la jugabilidad.
- **Sí:** sin controles táctiles, con aviso. **No:** botones virtuales en esta spec; se tratan aparte.
- **Sí:** `onChange` con snapshot agregado. **No:** un callback por cada valor; más ruido sin beneficio.
- **Sí:** los otros 7 juegos siguen simulados, distinguidos por `game.id`. **No:** un registro genérico de motores todavía; se generalizará cuando exista el segundo juego real.
- **Sí:** el nivel y las vidas del HUD vienen del motor solo para `rocas`. **No:** eliminar `POINTS_PER_LEVEL`; los juegos simulados lo siguen usando.
- **Nota:** el README del original menciona power-ups y estrella fugaz que `game.js` no implementa; no se tratan como requisito.
- **Nota:** el `game.js` original tiene el índice `RADII[size]` con tamaño 3 = grande; se conserva esa convención.
- **Nombres de archivos** (`lib/games/asteroids/`, `components/asteroids-canvas.tsx`) son una propuesta de esta spec, no una decisión previa del repo.

---

## Riesgos identificados

| Riesgo                                                                                       | Mitigación                                                                                                |
| -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Strict Mode monta el efecto dos veces y duplica el bucle o los listeners                     | `destroy()` idempotente en el cleanup y comprobación manual en dev (criterio de aceptación)               |
| `requestAnimationFrame` o listeners siguen activos tras salir de la ruta                     | `destroy()` cancela el rAF y llama a `detach()`; verificar navegando fuera y dentro                       |
| El `dt` acumulado al reanudar hace «saltar» las entidades                                    | `resume()` reinicia `lastTime`; se mantiene el tope de `dt` de 0.05 s del original                        |
| `preventDefault` en Espacio rompe el formulario del modal                                    | Solo se aplica con el motor activo; se retiran los listeners/`active` al abrir el modal                   |
| Doble `onGameOver` o `onChange` en cada frame provoca re-renders excesivos                   | `onGameOver` con bandera de un solo disparo; `onChange` solo cuando el snapshot cambia realmente          |
| `cacheComponents`: el reproductor queda bajo `<Suspense>` y el canvas solo existe en cliente | El canvas vive en un componente `"use client"` y el motor se instancia en `useEffect`, nunca en el render |
| Hidratación: acceder a `canvas`/`window` durante el render                                   | Todo acceso al DOM dentro de `useEffect`                                                                  |
| Next.js 16 difiere de lo conocido                                                            | Leer `node_modules/next/dist/docs/` antes del paso 5                                                      |
| El juego se ve borroso al escalar el canvas por CSS en pantallas HiDPI                       | Aceptado en esta spec (el original es vectorial a 800×600); mejora de nitidez fuera de alcance            |

---

## Qué **no** está en esta spec

- Controles táctiles ni soporte móvil real.
- Tetris, Arkanoid y demás juegos del catálogo.
- OVNIs, power-ups, estrella fugaz, sonido o rebalanceo.
- Rediseño visual del campo de juego.
- Puntuaciones remotas, ranking real o Supabase.
- Tests automatizados.

Cada uno de ellos, si se aborda, va en su propia spec.
