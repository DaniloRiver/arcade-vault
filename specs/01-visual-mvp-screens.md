# SPEC 01 — MVP visual: las 7 pantallas de Arcade Vault

> **Estado:** Implementado
> **Depende de:** ninguna
> **Fecha:** 2026-12-10
> **Objetivo:** Implementar en Next.js las 7 pantallas de `references/templates/` (Home, Biblioteca, Detalle, Reproductor, Acceso, Salón de la Fama y Acerca de) como MVP visual, con datos y comportamiento simulados y sin ningún juego real.

---

## Por qué existe esta spec

`references/templates/` contiene un prototipo en React UMD + Babel con router por hash, que no es código de producción. Esta spec lo traslada al App Router de Next.js 16 conservando el diseño y fija las decisiones de arquitectura (rutas, sesión simulada, datos mock) para que los juegos y el backend reales se añadan después sin rehacer la UI.

Estado actual del repo: `app/layout.tsx` ya carga las fuentes (Press Start 2P, JetBrains Mono, Courier Prime), los fondos `av-bg` / `av-noise` y los metadatos. `app/globals.css` (1294 líneas) ya incluye los tokens de tema y las clases del prototipo (portadas desde `references/templates/home-about/styles.css`). `app/page.tsx` sigue siendo el scaffold de Create Next App.

---

## Alcance

**Dentro:**

- 7 rutas del App Router: `/`, `/library`, `/games/[id]`, `/games/[id]/play`, `/auth`, `/hall-of-fame`, `/about`.
- Nav (escritorio y panel móvil con hamburguesa) y footer comunes en el layout, con los enlaces del nav de `home-about/` (Inicio, Biblioteca, Salón de la Fama, Acerca de).
- Datos mock tipados: los 8 juegos, las categorías y las puntuaciones sembradas (`seededScores`).
- Sesión simulada: `AuthProvider` (Context) + hook `useAuth`, persistida en `localStorage` bajo la clave `av_user`.
- Reproductor simulado: HUD, arena decorativa, puntuación aleatoria incremental, pausa, fin de partida y modal para guardar puntuación en `localStorage` (`av_scores`).
- Biblioteca con búsqueda por texto y filtro por categoría.
- Salón de la Fama con pestañas por juego y resaltado del usuario actual.
- Acerca de con formulario de contacto simulado (estado "enviado", sin red).
- Animaciones de reveal al hacer scroll de Home y About.
- Reemplazar el scaffold de `app/page.tsx` por la Home.
- Texto visible en español; nombre de producto "Arcade Vault".

**Fuera de alcance (para futuras specs):**

- Cualquier juego real o motor de juego (el reproductor solo simula).
- Backend, base de datos, API routes, Server Actions.
- Autenticación real (contraseñas, OAuth Google/GitHub, verificación de email). Los botones sociales son decorativos.
- Ranking real: el Salón de la Fama usa datos sembrados; las puntuaciones guardadas en `av_scores` no se muestran en él.
- Envío real del formulario de contacto (cubierto por la SPEC 02).
- Tests automatizados (Vitest/Playwright) y configuración de CI.
- Internacionalización, SEO avanzado, analíticas, accesibilidad más allá de lo que ya traen los templates.
- Rediseño: el diseño visual se replica de los templates, no se reinterpreta.

---

## Modelo de datos

Archivo propuesto: `lib/types.ts`. Los datos mock viven en `lib/games.ts` (alias `@/lib/...`, la raíz es `@/*`).

```ts
export type Category = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";
export type AccentColor = "cyan" | "magenta" | "yellow" | "green";

export interface Game {
  id: string;        // slug de ruta: "bloque-buster", "caida", ...
  title: string;
  short: string;
  long: string;
  cat: Category;
  cover: string;     // clase CSS de portada: "cover-bricks", ...
  color: AccentColor;
  best: number;
  plays: string;     // texto ya formateado: "12.4K"
}

export interface ScoreRow {
  rank: number;
  name: string;
  score: number;
  date: string;      // "DD/MM/2026"
}

export interface User {
  name: string;      // mayúsculas, máx. 10 caracteres
}

export interface SavedScore {
  game: string;      // Game.id
  score: number;
  name: string;
  at: number;        // Date.now()
}
```

Constantes: `GAMES: Game[]` (8 juegos tal cual `references/templates/data.jsx`), `CATS = ["TODOS", ...categorías]`, `PLAYERS: string[]`, `seededScores(seed: number, count = 12): ScoreRow[]` (determinista, misma lógica del template).

Claves de `localStorage`:

- `av_user`: `User | null` en JSON.
- `av_scores`: `SavedScore[]` en JSON.

---

## Plan de implementación

1. **Datos y tipos.** Crear `lib/types.ts` y `lib/games.ts` con `GAMES`, `CATS`, `PLAYERS` y `seededScores` portados de `data.jsx`. Verificación: `npm run build` sin errores de tipos.
2. **Sesión simulada.** Crear `components/auth-provider.tsx` (`"use client"`, Context con `user`, `login`, `signOut`, `saveScore`) y el hook `useAuth`. Montar el provider en `app/layout.tsx`. Debe leer `localStorage` tras montar para evitar errores de hidratación.
3. **Shell común.** Crear `components/nav.tsx` (cliente: enlace activo con `usePathname`, menú móvil, botón de usuario/Iniciar Sesión vía `useAuth`) y `components/footer.tsx`. Insertarlos en `app/layout.tsx` alrededor de `<main className="av-main">`. Verificación: el nav aparece sobre el scaffold actual.
4. **Biblioteca.** Crear `app/library/page.tsx`, `components/game-card.tsx` y el filtro/búsqueda cliente (portado de `biblioteca.jsx`). Las tarjetas enlazan a `/games/[id]`.
5. **Detalle.** Crear `app/games/[id]/page.tsx` (portado de `detalle.jsx`) con botones a `/games/[id]/play` y `/library`. Un `id` inexistente llama a `notFound()`.
6. **Reproductor.** Crear `app/games/[id]/play/page.tsx` y `components/game-player.tsx` (portado de `reproductor.jsx`): HUD, pausa, FIN, SALIR, modal de fin de partida que guarda con `saveScore`. `id` inexistente llama a `notFound()`.
7. **Acceso.** Crear `app/auth/page.tsx` (portado de `auth.jsx`): pestañas entrar/crear cuenta, login simulado con `login`, "Jugar como invitado", redirección a `/library` con `useRouter`.
8. **Salón de la Fama.** Crear `app/hall-of-fame/page.tsx` (portado de `salon.jsx`): pestañas por juego, tabla con `seededScores`, fila resaltada del usuario actual.
9. **Home.** Reemplazar `app/page.tsx` con la Home (portada de `home-about/home.jsx`), incluyendo siluetas flotantes, `MiniCard`, mini ranking y CTAs; extraer el hook de reveal (`IntersectionObserver`) a `lib/use-reveal.ts`.
10. **Acerca de.** Crear `app/about/page.tsx` (portado de `home-about/about.jsx`) con formulario de contacto simulado y reveal.
11. **Página 404 y metadatos.** Crear `app/not-found.tsx` con el estilo del sitio y `metadata` por ruta (título "… · Arcade Vault").
12. **Limpieza y revisión visual.** Quitar restos del scaffold (`public/*.svg` sin uso, imports muertos), comprobar contra `references/templates/Arcade Vault.html` que ninguna clase del CSS queda sin estilo y ajustar `globals.css` solo si falta algo.

Cada paso deja la app arrancable con `npm run dev`. Antes de escribir código hay que leer las guías relevantes en `node_modules/next/dist/docs/` (params asíncronos, `cacheComponents`, componentes cliente/servidor).

---

## Criterios de aceptación

- [ ] `npm run lint` termina sin errores ni warnings.
- [ ] `npm run build` termina sin errores.
- [ ] Existen y responden sin error las 7 rutas: `/`, `/library`, `/games/bloque-buster`, `/games/bloque-buster/play`, `/auth`, `/hall-of-fame`, `/about`.
- [ ] Las rutas `/games/<id>` y `/games/<id>/play` renderizan para cada `id` de `GAMES` (8 juegos).
- [ ] `/games/no-existe` y `/games/no-existe/play` muestran la página 404.
- [ ] El nav y el footer aparecen en las 7 rutas; el enlace de la ruta actual tiene la clase `active`.
- [ ] En ancho < 768 px el nav muestra la hamburguesa y abre/cierra el panel móvil.
- [ ] En `/library`, escribir texto filtra las tarjetas por título y elegir una categoría muestra solo los juegos de esa categoría.
- [ ] Hacer clic en una tarjeta lleva a `/games/<id>` y "JUGAR AHORA" lleva a `/games/<id>/play`.
- [ ] En `/auth`, enviar el formulario guarda `av_user` en `localStorage`, redirige a `/library` y el nav muestra el nombre en mayúsculas (máx. 10 caracteres).
- [ ] "Jugar como invitado" redirige a `/library` sin `av_user`; el nav muestra "Iniciar Sesión".
- [ ] El botón de usuario del nav cierra la sesión y elimina `av_user`.
- [ ] Tras recargar la página con `av_user` guardado, el nav sigue mostrando al usuario y no hay errores de hidratación en la consola.
- [ ] En el reproductor la puntuación sube mientras no hay pausa, "PAUSA" la detiene, "REANUDAR" la reanuda y "FIN" abre el modal de fin de partida.
- [ ] En el modal, "GUARDAR PUNTUACIÓN" añade una entrada a `av_scores` y muestra "PUNTUACIÓN GUARDADA"; "JUGAR DE NUEVO" reinicia puntuación, vidas y nivel; "VOLVER AL VAULT" lleva a `/library`.
- [ ] En `/hall-of-fame`, cambiar de pestaña muestra la tabla del juego elegido y la misma pestaña muestra siempre las mismas filas (datos deterministas).
- [ ] En `/about`, enviar el formulario muestra el estado de enviado sin peticiones de red y "ENVIAR OTRO MENSAJE" vuelve a mostrar el formulario vacío.
- [ ] Las secciones con reveal de `/` y `/about` aparecen al hacer scroll.
- [ ] La consola del navegador no muestra errores en ninguna de las 7 rutas en escritorio (1440 px) ni en móvil (390 px).
- [ ] `app/page.tsx` ya no contiene el scaffold de Create Next App.
- [ ] Ninguna cadena visible dice "Arcade Bot".

---

## Decisiones tomadas y descartadas

- **Sí:** las 7 pantallas (5 de la raíz + Home y About de `home-about/`), con el nav de `home-about/`. **No:** solo las 5 de la raíz; la Home es la entrada natural al sitio.
- **Sí:** rutas reales del App Router. **No:** replicar el router por hash en una sola página; contradice el framework y no permite URLs compartibles.
- **Sí:** rutas en inglés (`/library`, `/games/[id]`, `/hall-of-fame`) con UI en español, consistente con código en inglés. **No:** rutas en español.
- **Sí:** reutilizar el CSS ya presente en `app/globals.css`, fusión de los dos `styles.css`. **No:** reescribir con utilidades Tailwind, por riesgo de divergir del diseño.
- **Sí:** mantener las simulaciones del template (login falso, puntuación aleatoria, guardado local). **No:** pantallas totalmente estáticas.
- **Sí:** `AuthProvider` con Context y `useAuth`. **No:** que cada componente lea `localStorage`, por lógica duplicada y parpadeos de hidratación.
- **Sí:** nombre "Arcade Vault" (el mensaje inicial decía "Arcade Bot", se trató como un desliz). **No:** renombrar el producto.
- **Sí:** verificación con lint, build y checklist manual. **No:** instalar Vitest/Playwright en esta spec.
- **Sí:** los componentes sin interactividad (Detalle, Salón, About sin formulario) pueden ser Server Components; solo lo interactivo lleva `"use client"`.
- **No:** el archivo `references/templates/Untitled` (contiene "El diseño está mal implementado") no se interpreta como requisito; si alude a un problema concreto, se corrige en una spec posterior.
- **No:** `references/templates/home-about/arcade-vault-standalone.html` se usa solo como referencia visual, no se porta.
- **Nombres de archivos** (`lib/`, `components/`) son una propuesta de esta spec, no una decisión previa del repo.

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| `cacheComponents` exige que el acceso a datos dinámicos (como `params`) esté dentro de `<Suspense>` o se pregenere | Leer la guía de `cacheComponents` antes del paso 5; usar `generateStaticParams` para `/games/[id]` con los 8 ids de `GAMES` |
| Errores de hidratación al leer `localStorage` en el render inicial | Leerlo en un `useEffect` tras montar; render inicial siempre como "sin sesión" |
| `localStorage` deshabilitado o con JSON corrupto | `try/catch` alrededor de lecturas y escrituras; la app funciona sin persistir |
| Las clases del CSS del template dependen del DOM exacto (`#root`, `.av-main`, `.av-bg`) | Mantener esas estructuras en `layout.tsx` y comparar visualmente con `Arcade Vault.html` en el paso 12 |
| El `setInterval` del reproductor sigue activo al salir de la ruta | Limpiar el intervalo en el `return` del `useEffect` |
| Next.js 16 tiene cambios incompatibles respecto a lo conocido (params asíncronos, etc.) | Leer `node_modules/next/dist/docs/` antes de cada paso que toque rutas o caché |

---

## Qué **no** está en esta spec

- Ningún juego real ni motor de juego.
- Backend, base de datos o autenticación real.
- Ranking real conectado a las puntuaciones guardadas.
- Envío real del formulario de contacto (cubierto por la SPEC 02).
- Tests automatizados.
- Rediseño o cambios de la identidad visual.

Cada uno de ellos, si se aborda, va en su propia spec.
