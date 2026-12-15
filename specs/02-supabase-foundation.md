# SPEC 02 — Cimientos de Supabase en Next.js

> **Estado:** Aprobado
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-15
> **Objetivo:** Instalar y configurar Supabase en la app (dependencias, variables de entorno y clientes de navegador y servidor) y verificar la conexión con una ruta de diagnóstico, sin cambiar ninguna pantalla ni crear tablas.

---

## Por qué existe esta spec

«Implementar Supabase» abarca varias áreas: conexión, autenticación y puntuaciones. Esta spec cubre solo la primera para que las otras dos se apoyen en una base verificada. Cada área posterior lleva su propia spec.

Estado actual del repo: la sesión es simulada (`AuthProvider` + `av_user` en `localStorage`) y las puntuaciones son datos sembrados (SPEC 01). No existe proyecto de Supabase. `.env.local` ya contiene `SUPABASE_DB_PASSWORD` (junto con variables de Resend), pero faltan la URL y la clave publicable. `.gitignore` ignora `.env*`, por lo que un `.env.example` no se versionaría sin una excepción.

---

## Alcance

**Dentro:**

- Paso manual documentado: crear el proyecto de Supabase y copiar la URL y la clave publicable a `.env.local`.
- Dependencias `@supabase/supabase-js` y `@supabase/ssr`.
- Variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, con `.env.example` versionado (excepción `!.env.example` en `.gitignore`).
- Cliente de navegador (`lib/supabase/client.ts`) y cliente de servidor (`lib/supabase/server.ts`) basados en `@supabase/ssr`.
- Ruta de diagnóstico `GET /api/health/supabase` que confirma que la app alcanza el proyecto.
- Sección breve en `README.md` con la configuración de Supabase.

**Fuera de alcance (para futuras specs):**

- Autenticación: sustituir el login simulado y `AuthProvider` por Supabase Auth. Queda pensada con email + contraseña, sin OAuth ni magic link.
- `proxy.ts` de refresco de sesión (va con la spec de auth, donde ya hará algo útil).
- Tablas, políticas RLS y puntuaciones persistentes; el Salón de la Fama sigue con datos sembrados.
- Migrar `av_scores` de `localStorage` a la cuenta del usuario.
- Carpeta `supabase/`, CLI de Supabase, `config.toml` y migraciones (se añaden con la primera tabla).
- Supabase local con Docker.
- Tipos generados de la base de datos (`supabase gen types`).
- Cambios visuales o de UI.
- Tests automatizados.

---

## Modelo de datos

Esta spec no introduce estructuras de datos ni tablas. Solo añade configuración de entorno.

```bash
# .env.example
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Respuesta de la ruta de diagnóstico:

```ts
type HealthResponse =
  | { ok: true }
  | { ok: false; error: string }; // error sin datos sensibles
```

Convenciones:

- Solo se usan variables `NEXT_PUBLIC_*` con la clave publicable. Ninguna clave de servicio (`service_role`/secret) entra en esta spec.
- Los archivos de Supabase viven en `lib/supabase/` (alias `@/lib/supabase/...`).

---

## Plan de implementación

1. **Proyecto y entorno (manual).** Crear el proyecto en el dashboard de Supabase, copiar la URL y la clave publicable a `.env.local` con los nombres de arriba y crear `.env.example` con las mismas claves vacías. Añadir `!.env.example` a `.gitignore`. Verificación: `git status` muestra `.env.example` y no muestra `.env.local`.
2. **Dependencias.** Ejecutar `npm install @supabase/supabase-js @supabase/ssr`. Verificación: `npm run build` sin errores.
3. **Cliente de navegador.** Crear `lib/supabase/client.ts` con `createBrowserClient` leyendo las dos variables. Verificación: `npm run lint` sin errores ni warnings.
4. **Cliente de servidor.** Crear `lib/supabase/server.ts` con `createServerClient` y el almacén de cookies de Next 16 (`cookies()` es asíncrono; leer antes la guía en `node_modules/next/dist/docs/` y comprobar su interacción con `cacheComponents`). Verificación: `npm run build` sin errores de tipos.
5. **Ruta de diagnóstico.** Crear `app/api/health/supabase/route.ts` que usa el cliente de servidor, hace una consulta que no requiere tablas (p. ej. `auth.getSession()`) y devuelve `HealthResponse`. Verificación: con `npm run dev`, `GET /api/health/supabase` responde `{"ok":true}`.
6. **Fallo controlado.** Si faltan las variables o el proyecto es inalcanzable, los clientes lanzan un error claro que nombra la variable ausente y la ruta responde `{ ok: false, error }` con estado 500, sin volcar claves. Verificación: renombrar temporalmente una variable y comprobar la respuesta.
7. **Documentación.** Añadir a `README.md` los pasos de configuración y actualizar `CLAUDE.md` con la nota de que Supabase está instalado (clientes en `lib/supabase/`, variables, y que auth y puntuaciones siguen simulados). Verificación: un lector nuevo puede configurar el entorno solo con el README.

Cada paso deja la app arrancable con `npm run dev`.

---

## Criterios de aceptación

- [ ] `npm run lint` termina sin errores ni warnings.
- [ ] `npm run build` termina sin errores.
- [ ] `package.json` incluye `@supabase/supabase-js` y `@supabase/ssr`.
- [ ] `.env.example` está versionado con las dos variables vacías; `.env.local` no aparece en `git status`.
- [ ] Existen `lib/supabase/client.ts` y `lib/supabase/server.ts`.
- [ ] `GET /api/health/supabase` con las variables correctas responde 200 y `{"ok":true}`.
- [ ] Con una variable ausente, `GET /api/health/supabase` responde 500 con `ok: false` y un mensaje que nombra la variable, sin incluir ninguna clave.
- [ ] Ninguna clave real aparece en el repo (`git grep` de la clave no devuelve resultados).
- [ ] Ningún archivo de `app/` ni de `components/` existente (pantallas, `AuthProvider`) fue modificado.
- [ ] Las 7 rutas de la SPEC 01 siguen respondiendo sin errores en consola.
- [ ] `README.md` documenta la creación del proyecto y las variables necesarias.

---

## Decisiones tomadas y descartadas

- **Sí:** partir el trabajo en specs (cimientos → auth → puntuaciones). **No:** una sola spec con las tres áreas; toca más de tres áreas del sistema y mezcla decisiones de UI, seguridad y datos.
- **Sí:** `@supabase/ssr` con clientes separados de navegador y servidor. **No:** un único `createClient` de `supabase-js`; no gestiona cookies de sesión en el App Router.
- **Sí:** `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. **No:** `NEXT_PUBLIC_SUPABASE_ANON_KEY`; es el nombre legacy.
- **Sí:** proyecto cloud, creado a mano en esta spec. **No:** Supabase local con Docker; añade dependencias de herramientas sin tablas que justificarlas.
- **Sí:** diferir `supabase init`, `config.toml` y migraciones hasta la primera tabla. **No:** crear la carpeta vacía ahora; no hay nada que versionar.
- **Sí:** diferir `proxy.ts` a la spec de auth. **No:** añadirlo ahora; sin autenticación no refresca nada útil y añade riesgo al enrutado.
- **Sí:** ruta `/api/health/supabase` como verificación. **No:** script de Node ni solo build; la ruta prueba la red y las cookies del servidor.
- **Sí (para la spec de auth):** email + contraseña como método inicial. **No:** OAuth ni magic link en la primera versión. Decisión registrada aquí, no implementada.
- **Sí (para la spec de puntuaciones):** pendiente de decidir; no se fija ninguna regla de RLS en esta spec.
- **Nota:** `SUPABASE_DB_PASSWORD` ya existe en `.env.local`. Esta spec no la usa; sirve para una futura conexión directa a la base de datos o la CLI.
- **Nombres de archivos** (`lib/supabase/`, `app/api/health/supabase/`) son una propuesta de esta spec, no una decisión previa del repo.

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| `cacheComponents` y `cookies()` asíncrono en Next 16 pueden exigir `<Suspense>` o producir errores de build | Leer las guías de `node_modules/next/dist/docs/` antes del paso 4; la ruta de diagnóstico es un Route Handler, no una página |
| `.gitignore` con `.env*` oculta `.env.example` | Excepción `!.env.example` en el paso 1 y comprobación con `git status` |
| Filtrar claves en el repo o en mensajes de error | Solo clave publicable, error sin valores, `git grep` en los criterios |
| La ruta de diagnóstico expuesta en producción | Devuelve solo `ok`/`error` sin datos del proyecto; se elimina o se protege si deja de ser necesaria |
| Cambios incompatibles de `@supabase/ssr` respecto a ejemplos conocidos | Consultar la documentación vigente de Supabase para Next.js antes del paso 3 |

---

## Qué **no** está en esta spec

- Autenticación real ni cambios en `/auth` o `AuthProvider`.
- `proxy.ts` o refresco de sesión.
- Tablas, RLS, migraciones, CLI o carpeta `supabase/`.
- Puntuaciones persistentes ni Salón de la Fama real.
- Supabase local con Docker.
- Cambios visuales.

Cada uno de ellos, si se aborda, va en su propia spec.
