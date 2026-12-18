# Juegos implementados

Juegos de Arcade Vault con motor real (jugables y con ranking en Supabase). Datos tomados de la tabla `games` y de `lib/games/registry.ts`.

| Juego         | `id`            | Categoría | Color  | Portada        | Nivel inicial | Motor                      |
| ------------- | --------------- | --------- | ------ | -------------- | ------------- | -------------------------- |
| BLOQUE BUSTER | `bloque-buster` | ARCADE    | cyan   | `cover-bricks` | 1 a 5         | `lib/games/bloque-buster/` |
| ROCAS         | `rocas`         | SHOOTER   | yellow | `cover-rocas`  | no aplica     | `lib/games/asteroids/`     |
| TETRIS        | `tetris`        | PUZZLE    | cyan   | `cover-tetris` | 1 a 15        | `lib/games/tetris/`        |

Cada juego se monta con un componente cliente `components/<id>-canvas.tsx` y se registra en `REAL_GAMES`. Rutas: `/games/<id>` (detalle y ranking) y `/games/<id>/play` (reproductor).

## BLOQUE BUSTER (`bloque-buster`)

- **Resumen:** Rebota la pelota y destruye muros de neón.
- **Descripción:** Mueve la paleta con las flechas o con el ratón, rebota la pelota y rompe todos los bloques de cinco niveles con patrones distintos: parrilla, pirámide, ajedrez, huecos y marco con cruz. La pelota se acelera con cada nivel y tienes tres vidas.
- **Controles:** ← → / RATÓN MOVER · P / ESC PAUSA
- **Ranking:** 22 puntuaciones sembradas; mejor: 1.980 (máximo real posible: 2.080). Jugadas: 12.4K.
- **Spec:** `specs/06-bloque-buster-game.md`

## ROCAS (`rocas`)

- **Resumen:** Pulveriza asteroides en gravedad cero.
- **Descripción:** Tu nave triangular flota en vacío absoluto. Dispara y rota para dividir rocas en fragmentos cada vez más pequeños. Los bordes no existen: lo que sale por un lado vuelve a aparecer por el otro. Tres vidas y cada oleada trae más rocas.
- **Controles:** ← → ROTAR · ↑ PROPULSAR · ESPACIO DISPARAR · P / ESC PAUSA
- **Ranking:** 22 puntuaciones sembradas; mejor: 41.200. Jugadas: 15.6K.
- **Spec:** `specs/03-asteroids-game.md`

## TETRIS (`tetris`)

- **Resumen:** Encaja ocho tipos de pieza y limpia líneas.
- **Descripción:** Ocho piezas, incluida una tuerca con hueco, caen por un tablero de 10×20. Muévelas, rótalas y déjalas caer con precisión; cada 10 líneas sube el nivel y la caída se acelera. Una pieza fantasma te muestra dónde aterrizará.
- **Controles:** ← → MOVER · ↑ / X ROTAR · ↓ BAJAR · ESPACIO CAÍDA · P / ESC PAUSA
- **Ranking:** sin puntuaciones sembradas; empieza vacío. Jugadas: 0.
- **Spec:** `specs/05-tetris-game.md`

## Nota

Hasta ahora ninguno de los tres tiene puntuaciones reales guardadas (`is_seed = false`): todas las del ranking son datos de ejemplo. Los otros 6 juegos del catálogo (`caida`, `duelo-pixel`, `gloton`, `invasores`, `ranaria`, `serpentina`) existen en la base de datos pero siguen con una partida simulada.
