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

export type ContactFieldErrors = Partial<Record<ContactField, string>>;

export type ContactState =
  | { status: "idle" }
  | { status: "success"; name: string }
  | {
      status: "error";
      fieldErrors: ContactFieldErrors; // mensajes en español
      formError?: string; // fallo general (Resend, configuración, red)
      values: ContactInput; // lo escrito, para no perderlo
    };

// Formato básico: algo@dominio.tld, sin espacios ni saltos de línea.
const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

/** Recorta los tres campos. */
export function normalizeContact(input: ContactInput): ContactInput {
  return {
    name: input.name.trim(),
    email: input.email.trim(),
    msg: input.msg.trim(),
  };
}

/** Valida datos ya recortados. Devuelve `fieldErrors` vacío si todo es correcto. */
export function validateContact(input: ContactInput): ContactFieldErrors {
  const errors: ContactFieldErrors = {};
  const { name, email, msg } = normalizeContact(input);

  if (!name) errors.name = "Escribe tu nombre.";
  else if (name.length > CONTACT_LIMITS.name.max)
    errors.name = `El nombre no puede superar ${CONTACT_LIMITS.name.max} caracteres.`;

  if (!email) errors.email = "Escribe tu correo electrónico.";
  else if (email.length > CONTACT_LIMITS.email.max || !EMAIL_RE.test(email))
    errors.email = "Introduce un correo electrónico válido.";

  if (!msg) errors.msg = "Escribe un mensaje.";
  else if (msg.length < CONTACT_LIMITS.msg.min)
    errors.msg = `El mensaje debe tener al menos ${CONTACT_LIMITS.msg.min} caracteres.`;
  else if (msg.length > CONTACT_LIMITS.msg.max)
    errors.msg = `El mensaje no puede superar ${CONTACT_LIMITS.msg.max} caracteres.`;

  return errors;
}

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);
}

/** Genera asunto, texto plano y HTML del correo. Espera datos validados. */
export function buildContactEmail(input: ContactInput): {
  subject: string;
  text: string;
  html: string;
} {
  const { name, email, msg } = normalizeContact(input);
  // El asunto no admite saltos de línea (inyección de cabeceras).
  const subjectName = name.replace(/\s+/g, " ").trim();

  const text = `Nombre: ${name}\nCorreo: ${email}\n\nMensaje:\n${msg}`;
  const html =
    `<p><strong>Nombre:</strong> ${escapeHtml(name)}</p>` +
    `<p><strong>Correo:</strong> ${escapeHtml(email)}</p>` +
    `<p><strong>Mensaje:</strong></p>` +
    `<p style="white-space:pre-wrap">${escapeHtml(msg)}</p>`;

  return { subject: `Contacto Arcade Vault: ${subjectName}`, text, html };
}
