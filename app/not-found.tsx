import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "404 · Arcade Vault",
  description: "La página que buscas no existe.",
};

export default function NotFound() {
  return (
    <div className="fade-in">
      <section className="av-hero">
        <h1 className="flicker">404</h1>
        <div className="sub">
          GAME OVER · PÁGINA NO ENCONTRADA <span className="blink">_</span>
        </div>
        <div style={{ marginTop: 32, display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/library" className="btn xl pulse">
            ▶ VOLVER AL VAULT
          </Link>
          <Link href="/" className="btn xl ghost">
            IR AL INICIO
          </Link>
        </div>
      </section>
    </div>
  );
}
