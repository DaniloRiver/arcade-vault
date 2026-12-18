# Plantilla de spec de juego

Esqueleto que sigue `/add-game`. Reemplaza cada `<...>`; elimina lo que no aplique y deja explícito por qué. Mantén el idioma (español) y las etiquetas de estado de las specs existentes. Los criterios estándar van siempre; añade los específicos del juego al final de la lista.

---

```markdown
# SPEC NN — <Juego>: motor real y leaderboard (`<id>`)

> **Estado:** Borrador
> **Depende de:** SPEC 03, SPEC 04
> **Fecha:** <YYYY-MM-DD, leída de `date +%F`>
> **Objetivo:** <Una sola frase: portar/crear <Juego> como motor TypeScript en `/games/<id>/play`, con HUD, fin de partida y leaderboard reales.>

---

## Por qué existe esta spec

<Qué juego es, de dónde viene (`references/started-games/<carpeta>/` o idea nueva) y qué patrón sigue (SPEC 03/04). Estado actual del repo: entrada del catálogo, reproductor, registro de motores si existe o no.>

---

## Alcance

**Dentro:**

- Motor TypeScript en `lib/games/<id>/`, sin React ni DOM salvo el canvas.
- Componente cliente `components/<id>-canvas.tsx`.
- <Registro de motores en `lib/games/registry.ts` y migración de `rocas`, solo si aún no existe.>
- <Reemplazo de la entrada `<id>` del catálogo / entrada nueva `<id>`> en `lib/games.ts` y migración en `supabase/migrations/`.
- HUD de la plataforma con <puntuación, vidas, nivel> reales; pausa (botón y `P`/`Esc`), FIN, modal «FIN DEL JUEGO» automático y JUGAR DE NUEVO.
- Leaderboard: «GUARDAR PUNTUACIÓN» en `/games/<id>/play` aparece en `/games/<id>` y en la pestaña de `/hall-of-fame`.
- <Assets en `public/games/<id>/`.>

**Fuera de alcance (para futuras specs):**

- Controles táctiles (solo aviso «requiere teclado»).
- <Mecánicas que el README promete y `game.js` no implementa.>
- Sonido y música, rebalanceo, rediseño visual, <...>.
- Supabase Auth, rate limit y anticheat (siguen como en la SPEC 04).
- Modificar `references/started-games/`.
- Tests automatizados.

---

## Modelo de datos

<Contrato del motor y constantes portadas.>

\`\`\`ts
export interface <Juego>Snapshot {
score: number;
lives?: number;
level?: number;
}

export interface <Juego>Callbacks {
onChange: (s: <Juego>Snapshot) => void;
onGameOver: (finalScore: number) => void;
}
\`\`\`

<Archivos propuestos, constantes (con valores del original) y, si aplica, el tipo del registro.>

**Base de datos:** <Reemplazo: `update` de `short`/`long` en `games`, sin cambios de esquema. / Entrada nueva: `insert` en `games` (+ seed en `scores` con `is_seed = true`).> No hay tablas ni columnas nuevas, ni `GRANT` nuevos.

---

## Plan de implementación

Antes de escribir código, leer en `node_modules/next/dist/docs/` las guías de componentes cliente y de `cacheComponents`.

1. **Constantes y utilidades.** `constants.ts`, `utils.ts`. Verificación: `npm run build`.
2. **Entidades.** `entities.ts`. Verificación: `npm run lint`.
3. **Entrada.** `input.ts` con `attach/detach/setActive` y `preventDefault` condicionado. Verificación: lint y build.
4. **Motor.** `engine.ts` con la API estándar; <cambios respecto al original: sin HUD, sin overlay, sin reinicio con tecla>. Verificación: build; el motor no importa React.
5. **Componente canvas.** `components/<id>-canvas.tsx`. Verificación: en dev, entrar y salir de la ruta no deja listeners ni rAF activos; sin duplicados con Strict Mode.
6. **Registro de motores** (solo si no existe). `lib/games/registry.ts`; migrar `rocas`; retirar `REAL_GAME_ID`. Verificación: `/games/rocas/play` sigue jugable.
7. **Integración en el reproductor.** Añadir `<id>` al registro; HUD sin valores falsos; leyenda de controles. Verificación: `/games/<id>/play` jugable de principio a fin.
8. **Estilos y aviso táctil.** Reglas del canvas en `app/globals.css`; <clase `cover-<id>` si es entrada nueva>. Verificación: a 390 px, aviso visible y sin scroll horizontal.
9. **Catálogo y migración.** `lib/games.ts` y `supabase/migrations/NNNN_<...>.sql`, aplicada con `apply_migration`. Verificación: `list_tables`/`execute_sql` muestran la fila; `/games/<id>` muestra el texto nuevo.
10. **Revisión final.** Recorrer los criterios en desarrollo (capturas en `.playwright-screenshots/`), ejecutar lint y build.

Cada paso deja la app arrancable con `npm run dev`.

---

## Criterios de aceptación

Estándar:

- [ ] `npm run lint` termina sin errores ni warnings.
- [ ] `npm run build` termina sin errores.
- [ ] Existen `lib/games/<id>/{engine,entities,input,constants,types}.ts` y `components/<id>-canvas.tsx`; ningún archivo de `lib/games/<id>/` importa `react`.
- [ ] En `/games/<id>/play` aparece el canvas de <W>×<H> lógicos dentro del marco CRT y la arena simulada (`game-arena`) no se muestra.
- [ ] El HUD de la plataforma muestra <puntuación, vidas, nivel> reales y el canvas no dibuja HUD propio.
- [ ] Al terminar la partida se abre automáticamente el modal «FIN DEL JUEGO» con la puntuación final, y `onGameOver` se dispara una sola vez.
- [ ] El botón FIN detiene el juego y abre el modal con la puntuación actual.
- [ ] PAUSA y la tecla `P`/`Esc` congelan el juego; REANUDAR continúa sin saltos.
- [ ] Con el modal abierto, escribir espacios en el campo de nombre funciona y no afecta al juego; con el juego activo, las teclas del juego no desplazan la página.
- [ ] JUGAR DE NUEVO inicia una partida nueva (puntuación 0 y estado inicial); VOLVER AL VAULT lleva a `/library`.
- [ ] Al salir de `/games/<id>/play` y volver hay un único bucle activo y los listeners se retiran; con Strict Mode no se duplican.
- [ ] A 390 px se muestra el aviso «requiere teclado» y no hay scroll horizontal.
- [ ] «GUARDAR PUNTUACIÓN» inserta una fila en `scores` con `game_id = '<id>'`, el nombre del modal y la puntuación final, con `is_seed = false`, y añade la entrada a `av_scores`.
- [ ] La puntuación guardada aparece en `/games/<id>` y en la pestaña de `<id>` de `/hall-of-fame` tras recargar, si entra en el top.
- [ ] Pulsar «GUARDAR PUNTUACIÓN» dos veces seguidas inserta una sola fila.
- [ ] `games` y `lib/games.ts` tienen el mismo `id`, `title`, `short`, `long`, `cat`, `cover` y `color` para `<id>`.
- [ ] `/games/<id>` muestra el texto nuevo (sin mecánicas que el juego no tiene).
- [ ] `rocas` y los juegos que siguen simulados se comportan como antes.
- [ ] `references/started-games/` queda sin cambios (`git status` no lo muestra).
- [ ] La consola del navegador no muestra errores en `/games/<id>`, `/games/<id>/play` y `/hall-of-fame` en escritorio (1440 px) ni al recargar.

Específicos de <Juego>:

- [ ] <Controles: tecla → acción, con las mismas constantes que el original.>
- [ ] <Reglas de puntuación, p. ej. «1 línea = 100».>
- [ ] <Condición de fin de partida y progresión de nivel.>
- [ ] <Otros comportamientos verificables.>

---

## Decisiones tomadas y descartadas

- **Sí:** <reemplazar `<id>` existente / crear entrada nueva>. **No:** <la alternativa>; <motivo>.
- **Sí:** motor TypeScript sin React con callbacks. **No:** copiar `game.js` en un `useEffect` ni iframe del `index.html` (no comunica puntuación, pausa ni guardado).
- **Sí:** HUD y modal de la plataforma. **No:** conservar HUD ni overlay de game over del canvas.
- **Sí:** aspecto original del juego. **No:** recolorear con los acentos de la plataforma.
- **Sí:** sin controles táctiles, con aviso. **No:** botones virtuales (otra spec).
- **Sí:** el ranking usa `submitScore` y `lib/scores.ts` sin cambios. **No:** tocar el leaderboard (SPEC 04).
- **Nota:** <discrepancias README ↔ código y cómo se resolvieron.>
- **Nombres de archivos** son una propuesta de esta spec.

---

## Riesgos identificados

| Riesgo                                                                       | Mitigación |
| ---------------------------------------------------------------------------- | ---------- |
| <Copiar de `pattern.md` § 6 los que apliquen y añadir los propios del juego> | <...>      |

---

## Qué **no** está en esta spec

- Controles táctiles ni soporte móvil real.
- <Mecánicas no implementadas, sonido, rebalanceo, rediseño>.
- Auth, rate limit, anticheat y puntuaciones calculadas (`best`, `plays`).
- Tests automatizados.

Cada uno de ellos, si se aborda, va en su propia spec.
```
