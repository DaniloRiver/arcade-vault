"use server";

import { Resend } from "resend";
import {
  buildContactEmail,
  normalizeContact,
  validateContact,
  type ContactState,
} from "@/lib/contact";

const GENERIC_ERROR =
  "No pudimos enviar tu mensaje. Inténtalo de nuevo en unos minutos.";

function field(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function sendContactMessage(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const values = normalizeContact({
    name: field(formData, "name"),
    email: field(formData, "email"),
    msg: field(formData, "msg"),
  });

  const fieldErrors = validateContact(values);
  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", fieldErrors, values };
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM_EMAIL;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!apiKey || !from || !to) {
    console.error("[contact] Faltan variables de entorno de Resend.");
    return { status: "error", fieldErrors: {}, formError: GENERIC_ERROR, values };
  }

  try {
    // Se instancia dentro de la acción para que el build no falle sin clave.
    const resend = new Resend(apiKey);
    const { subject, text, html } = buildContactEmail(values);
    const { error } = await resend.emails.send({
      from,
      to,
      replyTo: values.email,
      subject,
      text,
      html,
    });

    if (error) {
      console.error("[contact] Resend devolvió un error:", error);
      return { status: "error", fieldErrors: {}, formError: GENERIC_ERROR, values };
    }
  } catch (err) {
    console.error("[contact] Fallo al enviar con Resend:", err);
    return { status: "error", fieldErrors: {}, formError: GENERIC_ERROR, values };
  }

  return { status: "success", name: values.name };
}
