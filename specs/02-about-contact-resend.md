# SPEC 02 — Envío real del formulario de contacto de Acerca de con Resend

> **Estado:** Aprobado
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-15
> **Objetivo:** Sustituir el envío simulado del formulario de contacto de `/about` por una Server Action que envía un correo real al equipo mediante el SDK de Resend.

---

## Por qué existe esta spec

La SPEC 01 dejó `/about` completa a nivel visual, pero `components/contact-form.tsx` solo simula el envío (muestra el estado "enviado" sin red) y la SPEC 01 dejó explícitamente fuera el "envío real del formulario de contacto". Esta spec cierra ese hueco y es la primera del proyecto que introduce código de servidor y secretos (variables de entorno), por lo que fija cómo se hace.

Estado actual del repo: `app/about/page.tsx` ya renderiza la página completa y `<ContactForm />` (cliente) con campos `name`, `email`, `msg`, animación `shake` ante campos vacíos y el estado de éxito tipo terminal "VAULT-OS // TERMINAL". No existe ninguna dependencia de Resend, ni `.env*`, ni Server Actions.

---

## Alcance

**Dentro:**

- Instalar el SDK oficial `resend` como dependencia.
- Server Action `sendContactMessage` en `app/about/actions.ts` que valida los datos en el servidor y envía un único correo al equipo con Resend.
- Validación en servidor de `name`, `email` y `msg` (obligatorios, recortados, con límites de longitud, formato de email), sin depender de la validación del cliente.
- Correo único al equipo (`CONTACT_TO_EMAIL`) con `reply-to` igual al email del visitante, en texto plano y HTML simple, con los datos del visitante escapados.
- Configuración por variables de entorno: `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, `CONTACT_TO_EMAIL`, documentadas en `.env.example` (raíz) y en `specs/.env.template`, que ya existe vacío y se conserva.
- Adaptar `components/contact-form.tsx` para usar la acción con `useActionState`: estado de envío en curso, errores por campo, aviso general de fallo del servidor y conservación de lo escrito ante cualquier error.
- Mantener el estado de éxito tipo terminal y el botón "ENVIAR OTRO MENSAJE" existentes; el texto de éxito solo se muestra tras confirmación real de Resend.
- Mantener el efecto `shake` cuando el envío es rechazado por validación.
- Texto visible en español.

**Fuera de alcance (para futuras specs):**

- Correo de confirmación o acuse al visitante.
- Honeypot, rate limit por IP, CAPTCHA o cualquier otra protección anti-spam más allá de la validación en servidor.
- Dominio propio verificado en Resend: en producción se configura por entorno, pero el alta del dominio y DNS no forma parte de la spec.
- Plantillas con React Email.
- Guardar los mensajes en base de datos o panel de administración para leerlos.
- Reintentos automáticos, colas o webhooks de Resend.
- Tests automatizados (siguen sin existir en el repo).
- Cambios visuales al formulario o a `/about` más allá de los estados de error y de envío en curso.
- Otros formularios del sitio.

---

## Modelo de datos

Archivo propuesto: `lib/contact.ts` (tipos, constantes de validación, función de validación y generación del correo). Alias `@/lib/contact`.

```ts
export const CONTACT_LIMITS = {
  name: { max: 60 },
  email: { max: 254 },
  msg: { min: 10, max: 2000 },
} as const;

export interface ContactInput {
  name: string;
  email: string;
  msg: string;
}

export type ContactField = keyof ContactInput;

export type ContactState =
  | { status: "idle" }
  | { status: "success"; name: string }
  | {
      status: "error";
      fieldErrors: Partial<Record<ContactField, string>>; // mensajes en español
      formError?: string; // fallo general (Resend, configuración, red)
      values: ContactInput; // lo escrito, para no perderlo
    };
```

Variables de entorno (solo servidor, sin prefijo `NEXT_PUBLIC_`):

- `RESEND_API_KEY`: clave de la API de Resend.
- `CONTACT_FROM_EMAIL`: remitente, p. ej. `Arcade Vault <onboarding@resend.dev>` en desarrollo.
- `CONTACT_TO_EMAIL`: bandeja del equipo que recibe los mensajes.

Convenciones:

- La validación recorta (`trim`) los tres campos antes de comprobar y antes de enviar.
- El `subject` del correo es `Contacto Arcade Vault: <name>` con el nombre ya recortado y sin saltos de línea.
- Los valores del visitante se escapan antes de insertarse en el HTML del correo.
- Esta feature no introduce persistencia: no se guarda nada en `localStorage` ni en base de datos.

---

## Plan de implementación

1. **Dependencia y entorno.** Instalar `resend` con `npm install resend`. Crear `.env.example` en la raíz con las tres variables vacías y rellenar `specs/.env.template` con las mismas tres variables vacías. Añadir `!.env.example` a `.gitignore` (hoy `.env*` lo ignora; `!.env.template` ya está añadido). Verificación: `npm run build` sin errores y `.env.example` aparece en `git status`.
2. **Validación y plantilla.** Crear `lib/contact.ts` con `CONTACT_LIMITS`, los tipos, `validateContact(input)` (devuelve `fieldErrors` en español) y `buildContactEmail(input)` (devuelve `subject`, `text` y `html` con escapado). Verificación: `npm run lint` y `npm run build` sin errores.
3. **Server Action.** Crear `app/about/actions.ts` con `"use server"` y `sendContactMessage(prev, formData): Promise<ContactState>`: lee el `FormData`, valida, comprueba que existan las tres variables de entorno, instancia `Resend` dentro de la acción (no a nivel de módulo) y llama a `resend.emails.send({ from, to, replyTo, subject, text, html })`. Si Resend devuelve `error` o lanza una excepción, responde `formError` genérico y registra el detalle con `console.error` sin exponerlo al cliente. `app/about/actions.ts` solo exporta funciones async; tipos y constantes se quedan en `lib/contact.ts`. Antes de escribir, leer la guía de Server Actions en `node_modules/next/dist/docs/` por el efecto de `cacheComponents` y los cambios de Next 16. Verificación: `npm run build` sin errores.
4. **Conectar el formulario.** Modificar `components/contact-form.tsx` para usar `useActionState(sendContactMessage, { status: "idle" })`. Campos con `name="name"`, `name="email"`, `name="msg"` y `defaultValue` tomado de `state.values` tras un error. Deshabilitar el botón y mostrar "ENVIANDO…" mientras `isPending`. Mostrar el error de cada campo bajo su input y `formError` en una línea con estilo de terminal (`[ERROR] …`). Activar `shake` cuando llega un estado de error. Mantener la vista de éxito y "ENVIAR OTRO MENSAJE", que debe volver a un formulario vacío. Verificación: `npm run dev`, enviar un mensaje con claves reales y recibirlo.
5. **Documentar.** Actualizar `CLAUDE.md` con una línea sobre las variables de entorno y el uso de Resend en `app/about/actions.ts`, indicando que antes de desplegar `CONTACT_FROM_EMAIL` debe usar un dominio verificado en Resend. Marcar en SPEC 01 que el envío real del contacto lo cubre esta spec. Verificación: `npm run lint` y `npm run build` sin errores.

Cada paso deja la app arrancable con `npm run dev`. Hasta el paso 4 el formulario sigue funcionando como simulación.

---

## Criterios de aceptación

- [ ] `npm run lint` termina sin errores ni warnings.
- [ ] `npm run build` termina sin errores.
- [ ] `package.json` incluye `resend` en `dependencies`.
- [ ] `.env.example` existe, está versionado y lista `RESEND_API_KEY`, `CONTACT_FROM_EMAIL` y `CONTACT_TO_EMAIL` sin valores reales.
- [ ] `specs/.env.template` lista las mismas tres variables sin valores reales y `.gitignore` no ignora ninguno de los dos archivos de plantilla.
- [ ] `.env.local` con claves reales no aparece en `git status`.
- [ ] Ningún archivo en `.next/static` contiene el valor de `RESEND_API_KEY` ni la cadena `re_` de una clave real (la clave solo existe en el servidor).
- [ ] Con claves válidas, enviar el formulario de `/about` con datos correctos entrega un correo a `CONTACT_TO_EMAIL`.
- [ ] El correo recibido tiene asunto `Contacto Arcade Vault: <nombre>`, contiene nombre, email y mensaje, y al pulsar "Responder" el destinatario es el email del visitante.
- [ ] Tras el envío correcto se muestra la vista de terminal con "MENSAJE RECIBIDO" y el nombre en mayúsculas, y "ENVIAR OTRO MENSAJE" devuelve el formulario vacío.
- [ ] Mientras la acción está en curso el botón está deshabilitado y muestra "ENVIANDO…".
- [ ] Enviar con un campo vacío no envía correo, muestra el error bajo ese campo, activa `shake` y conserva lo escrito en los demás campos.
- [ ] Un email con formato inválido (p. ej. `abc`) se rechaza en el servidor aunque se salte la validación del navegador.
- [ ] Un mensaje de menos de 10 o más de 2000 caracteres se rechaza con su mensaje de error.
- [ ] Un nombre con `<script>alert(1)</script>` llega al correo como texto escapado en el HTML, no como etiqueta.
- [ ] Un nombre con salto de línea no produce un `subject` con salto de línea.
- [ ] Sin `RESEND_API_KEY` configurada, el formulario muestra el aviso general "[ERROR] …" sin romper la página y sin revelar el nombre de la variable al visitante.
- [ ] Con una clave de API inválida, el formulario muestra el aviso general, conserva lo escrito y permite reintentar.
- [ ] El error técnico de Resend se registra en la consola del servidor y no aparece en el HTML ni en la respuesta al navegador.
- [ ] `CLAUDE.md` indica que antes de desplegar `CONTACT_FROM_EMAIL` debe usar un dominio verificado (no `onboarding@resend.dev`).
- [ ] La consola del navegador no muestra errores en `/about` en escritorio (1440 px) ni en móvil (390 px).
- [ ] El diseño de `/about` no cambia respecto a la SPEC 01 salvo los textos de error y de envío en curso.

---

## Decisiones tomadas y descartadas

- **Sí:** Server Action. **No:** Route Handler `/api/contact`; no hay otro cliente que consuma el endpoint y es más código y superficie pública.
- **Sí:** SDK oficial `resend`. **No:** llamar a la API REST con `fetch`; el SDK tipa la respuesta y devuelve `{ data, error }`.
- **Sí:** un único correo al equipo. **No:** acuse al visitante; exige dominio verificado y permite usar el formulario como relay de spam hacia terceros.
- **Sí:** `reply-to` con el email del visitante y `from` fijo del proyecto. **No:** usar el email del visitante como `from`; Resend lo rechaza y falsificaría la identidad del remitente.
- **Sí:** remitente y destinatario por variables de entorno. **No:** fijarlos en código; en desarrollo se usa `onboarding@resend.dev` hacia el correo propio y en producción el dominio verificado, sin tocar el código.
- **Sí:** validación en servidor con límites de longitud. **No:** confiar en la validación del cliente, que se omite con una petición directa.
- **Sí:** texto plano + HTML simple con escapado manual en `lib/contact.ts`. **No:** React Email; una dependencia más para un solo correo.
- **Sí:** conservar lo escrito ante cualquier error. **No:** reiniciar el formulario; el visitante perdería su mensaje.
- **Sí:** instanciar `Resend` dentro de la acción. **No:** a nivel de módulo; evita que `npm run build` falle cuando falta la clave.
- **Sí:** sin honeypot, rate limit ni CAPTCHA por decisión del usuario. Queda como riesgo aceptado y candidato a una spec posterior.
- **Sí:** mensaje de error genérico al visitante. **No:** exponer el error de Resend; podría filtrar detalles de configuración.
- **Sí:** plantilla de variables en `.env.example` (raíz) y en `specs/.env.template`. **No:** solo una; la raíz es lo que esperan las herramientas y `specs/.env.template` es el archivo que el usuario ya creó.
- **Nombres de archivos** (`lib/contact.ts`, `app/about/actions.ts`) son una propuesta de esta spec, no una decisión previa del repo.

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| Sin protección anti-spam, un bot puede agotar la cuota de Resend | Riesgo aceptado; límites de longitud en servidor y spec posterior con rate limit o CAPTCHA si aparece abuso |
| `onboarding@resend.dev` solo permite enviar al correo del propietario de la cuenta de Resend | En desarrollo, `CONTACT_TO_EMAIL` debe ser ese correo; en producción hace falta dominio verificado antes de desplegar |
| La clave de API se filtra al cliente o al repositorio | Variable sin `NEXT_PUBLIC_`, `.env*` ignorado por git y criterio de aceptación que revisa `.next/static` |
| Inyección de HTML o de cabeceras con datos del visitante | Escapado en el HTML, `subject` sin saltos de línea y `reply-to` solo tras validar el formato del email |
| Next.js 16 con `cacheComponents` cambia el comportamiento de Server Actions respecto a lo conocido | Leer `node_modules/next/dist/docs/` antes del paso 3 |
| Resend caído o con error de red deja al visitante sin respuesta | `try/catch`, aviso general y formulario conservado para reintentar |
| La API de `resend` cambia entre versiones (forma de `replyTo`, `{ data, error }`) | Consultar la documentación vigente de Resend al instalar y fijar la versión instalada en `package.json` |

---

## Qué **no** está en esta spec

- Correo de confirmación al visitante.
- Honeypot, rate limit, CAPTCHA u otra protección anti-spam.
- Alta y verificación del dominio en Resend.
- Plantillas con React Email.
- Almacenar los mensajes en base de datos o un panel para leerlos.
- Tests automatizados.
- Cambios de diseño en `/about`.

Cada uno de ellos, si se aborda, va en su propia spec.
