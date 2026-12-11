"use client";

import { useReveal } from "@/lib/use-reveal";

/** Activa el reveal al hacer scroll para los `.reveal` de la página que lo monta. */
export function RevealObserver() {
  useReveal();
  return null;
}
