"use client";

import { useActionState, useEffect, useState } from "react";
import { sendContactMessage } from "@/app/about/actions";
import type { ContactState } from "@/lib/contact";

const INITIAL: ContactState = { status: "idle" };

/** Formulario de contacto: envía el mensaje con la Server Action de Resend. */
export function ContactForm() {
  const [state, formAction, isPending] = useActionState(sendContactMessage, INITIAL);
  const [dismissed, setDismissed] = useState<ContactState | null>(null);
  const [seen, setSeen] = useState<ContactState>(state);
  const [shake, setShake] = useState(false);

  // Cada estado de error nuevo dispara el shake (ajuste de estado durante el render).
  if (seen !== state) {
    setSeen(state);
    if (state.status === "error") setShake(true);
  }

  useEffect(() => {
    if (!shake) return;
    const t = setTimeout(() => setShake(false), 400);
    return () => clearTimeout(t);
  }, [shake]);

  const sent = state.status === "success" && dismissed !== state ? state.name : null;
  const values = state.status === "error" ? state.values : { name: "", email: "", msg: "" };
  const errors = state.status === "error" ? state.fieldErrors : {};
  const formError = state.status === "error" ? state.formError : undefined;

  return (
    <form className={"contact-form" + (shake ? " shake" : "")} action={formAction} noValidate>
      {!sent ? (
        <>
          <div className="field">
            <label htmlFor="contact-name">NOMBRE</label>
            <input
              id="contact-name"
              name="name"
              defaultValue={values.name}
              placeholder="px_kai"
            />
            {errors.name && <span className="field-error">{errors.name}</span>}
          </div>
          <div className="field">
            <label htmlFor="contact-email">CORREO ELECTRÓNICO</label>
            <input
              id="contact-email"
              name="email"
              type="email"
              defaultValue={values.email}
              placeholder="jugador@vault.gg"
            />
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>
          <div className="field">
            <label htmlFor="contact-msg">MENSAJE</label>
            <textarea
              id="contact-msg"
              name="msg"
              rows={5}
              defaultValue={values.msg}
              placeholder="Cuéntanos qué tienes en mente…"
            ></textarea>
            {errors.msg && <span className="field-error">{errors.msg}</span>}
          </div>
          {formError && <div className="form-error">[ERROR] {formError}</div>}
          <button
            className="btn xl press"
            type="submit"
            disabled={isPending}
            style={{ width: "100%" }}
          >
            {isPending ? "ENVIANDO…" : "▶ ENVIAR MENSAJE"}
          </button>
        </>
      ) : (
        <div className="terminal-success">
          <div className="term-bar">
            <span className="dot r"></span>
            <span className="dot y"></span>
            <span className="dot g"></span>
            <span className="term-title">VAULT-OS // TERMINAL</span>
          </div>
          <div className="term-body">
            <div className="line">
              <span className="prompt">vault@arcade:~$</span> ./send_message --to=team
            </div>
            <div className="line dim">[OK] Conectando con servidor…</div>
            <div className="line dim">[OK] Validando contenido…</div>
            <div className="line dim">[OK] Transmitiendo paquete…</div>
            <div className="line success">
              &gt; MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS, {sent.toUpperCase()}.
              <span className="caret">_</span>
            </div>
            <div style={{ marginTop: 18 }}>
              <button className="btn ghost" type="button" onClick={() => setDismissed(state)}>
                ENVIAR OTRO MENSAJE
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
