---
name: add-game
description: Diseña la spec para añadir un juego jugable con leaderboard a Arcade Vault, portado desde references/started-games/ o creado desde cero, siguiendo el patrón de las SPEC 03 (motor + reproductor) y SPEC 04 (tablas games/scores). Genera specs/NN-<juego>-game.md en estado Borrador y se detiene.
disable-model-invocation: true
argument-hint: "<carpeta de references/started-games (nombre, número o slug) o descripción del juego>"
allowed-tools: Read, Glob, Grep, Write, AskUserQuestion, Bash(ls:*), Bash(cat:*), Bash(date:*), Bash(wc:*), Bash(git status:*), mcp__supabase__list_tables
---

# /add-game — Diseñador de specs para juegos con leaderboard

## Contexto de la sesión

Fecha de hoy (úsala en la cabecera de la spec, nunca la adivines):
!`date +%F`

Specs existentes:
!`ls specs/ 2>/dev/null || echo "No existe la carpeta specs/"`

Juegos de referencia disponibles:
!`ls references/started-games/ 2>/dev/null || echo "No existe references/started-games/"`

Motores ya implementados:
!`ls lib/games/ 2>/dev/null || echo "Ninguno"`

Migraciones existentes:
!`ls supabase/migrations/ 2>/dev/null || echo "Ninguna"`

Registro de motores (si existe, ya se generalizó el reproductor):
!`ls lib/games/registry.ts 2>/dev/null || echo "No existe lib/games/registry.ts (el reproductor aún usa REAL_GAME_ID)"`

Ids del catálogo actual (`lib/games.ts`):
!`grep -n "^    id:" lib/games.ts`

Estado de git:
!`git status --short`

---

Este skill **no escribe código**. Produce una spec que luego ejecuta `/spec-impl`. Su trabajo es investigar el juego, detectar lo que no está claro, preguntar y dejar `specs/NN-<id>-game.md` lista para revisar.

Antes de empezar, lee (en este orden) `pattern.md` y `spec-template.md`, ambos en la carpeta de este skill. `pattern.md` es el patrón técnico de la plataforma; `spec-template.md` es la forma de la spec. Las respuestas al usuario van en español, igual que las specs del repo.

## Fase 1 — Contexto del proyecto

1. Lee `CLAUDE.md` (y `README.md` si hace falta).
2. Lee `specs/03-asteroids-game.md` y `specs/04-leaderboard-and-games-table.md`: son la fuente del patrón, del idioma y de las etiquetas de estado (`Borrador`, `Aprobado`, `Implementado`).
3. Lee `lib/games.ts`, `components/game-player.tsx` y, si existe, `lib/games/registry.ts`, para saber cómo se enchufan hoy los juegos reales.
4. Mira el número de la última migración en `supabase/migrations/` y el último número en `specs/`.
5. Si dudas de que el catálogo de `games` en Supabase coincida con `lib/games.ts`, consulta `mcp__supabase__list_tables` (solo lectura).

Si `$ARGUMENTS` viene vacío, lista `references/started-games/` y pregunta qué juego se quiere añadir (de la carpeta o uno nuevo). No sigas hasta tener respuesta.

## Fase 2 — Entender el juego

**A. Viene de `references/started-games/`.** `$ARGUMENTS` puede ser el nombre completo (`03-tetris`), el número (`03`) o el slug (`tetris`). Si no coincide, muestra las carpetas y pide corregirlo.

Lee todo lo que haya en la carpeta: `README.md`, `CLAUDE.md`, `requirements.md`, `index.html`, `style.css`, `game.js` y extras (`levels.js`, `assets/`, sonidos, spritesheets). Con ello, completa el **inventario de portado** de `pattern.md` (globals, acceso al DOM, listeners, `requestAnimationFrame` a nivel de módulo, HUD o overlays dibujados en canvas, reinicio propio, resolución lógica, controles, puntuación, vidas, nivel, assets, sonido). Anota las **discrepancias entre README y código**: el código manda y lo que el README promete y no existe va a «fuera de alcance» (como pasó con OVNIs y power-ups en SPEC 03).

La carpeta `references/` es de solo lectura: nunca se modifica.

**B. No viene de la carpeta (idea nueva).** Recoge por preguntas: mecánica central, controles, cómo se puntúa, si hay vidas y niveles, condición de fin y resolución lógica del campo.

## Fase 3 — Preguntas

Haz las preguntas en bloques de 3 a 5 con `AskUserQuestion`, con tu recomendación primero. No preguntes lo que puedas deducir del código o del patrón. Cubre siempre:

1. **Catálogo.** ¿Reemplaza una entrada simulada existente o crea una nueva? Si reemplaza, sugiere la afín según el catálogo (p. ej. Tetris → `caida`, Arkanoid → `bloque-buster`) y avisa de que el `id` y la fila de `games` se conservan. Si es nueva, pide `id` (slug), `title`, `cat` (`ARCADE|PUZZLE|SHOOTER|VERSUS`), `color` (`cyan|magenta|yellow|green`) y la clase `cover-*`.
2. **Texto del catálogo.** `short` y `long` fieles al juego real (sin mecánicas que no existen).
3. **HUD de la plataforma.** Qué muestra: puntuación siempre; vidas y nivel solo si el juego los tiene. Datos extra (siguiente pieza, líneas) dentro del canvas o fuera de alcance.
4. **Assets y sonido.** Si hay imágenes o audio, ¿se sirven desde `public/games/<id>/` o se dejan fuera? (Sonido y música suelen ir en otra spec.)
5. **Puntuaciones sembradas.** Solo para entrada nueva: ¿seed con `is_seed = true` o ranking vacío con estado vacío?
6. **Fuera de alcance.** Controles táctiles, nuevas mecánicas, rebalanceo y cualquier otra cosa que surja: propón dejarlo para otra spec.

Deja de preguntar cuando puedas responder sin suponer: qué archivos aparecen o cambian, cuál es el primer y el último paso ejecutable y cómo se verifica que está terminado.

Si el juego no cabe en una spec (multijugador online, editor de niveles, etc.), propón dividirlo antes de seguir.

## Fase 4 — Escribir la spec

Con todo respondido, escribe la spec completa de una vez (sin pedir confirmación sección a sección) siguiendo `spec-template.md`:

- Número `NN` = mayor número de `specs/` + 1, a dos cifras. Slug `<id>-game` (p. ej. `05-caida-game.md`). Si el archivo existe, pregunta antes de tocarlo.
- `Estado: Borrador`, `Depende de: SPEC 03, SPEC 04` (comprueba que existen), fecha del contexto de la sesión.
- Si **no existe** `lib/games/registry.ts`, esta es la primera spec que generaliza el reproductor: incluye en el plan el paso de crear el registro y migrar `rocas` (ver `pattern.md`). Si ya existe, solo se añade una entrada.
- Si el juego reemplaza una entrada: migración de actualización de texto. Si es nueva: `lib/games.ts`, clase `cover-*` en `app/globals.css` y migración de inserción en `games` (+ seed opcional). El número de migración es el siguiente libre.
- Criterios de aceptación booleanos y verificables: los estándar de `spec-template.md` más los específicos del juego (reglas de puntuación, niveles, controles).
- Las decisiones y lo descartado deben reflejar lo respondido en la Fase 3.

Termina confirmando: ruta de la spec, que está en `Borrador` y que debe pasarse a `Aprobado` tras revisarla, y que el siguiente paso es `/spec-impl NN-<id>-game`. **Para ahí.**

## Reglas duras

- No escribas código, migraciones ni ningún archivo que no sea la spec.
- No modifiques `references/started-games/`.
- No marques la spec como `Aprobado`.
- No asumas decisiones que el usuario no confirmó; pregunta en la Fase 3.
- No propongas implementar la spec después de guardarla.
- No pidas cambios en `submitScore`, `lib/score-input.ts` ni `lib/scores.ts`: el ranking funciona por `game.id` (ver `pattern.md`). Solo plantéalo si el juego tiene un tipo de puntuación que no cabe en un entero 0..2.147.483.647 o ordena ascendente (p. ej. tiempo): eso exige su propia spec.
