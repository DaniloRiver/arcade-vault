"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth-provider";

type NavKey = "home" | "library" | "hall-of-fame" | "about" | "auth";

const LINKS: { key: Exclude<NavKey, "auth">; href: string; label: string }[] = [
  { key: "home", href: "/", label: "Inicio" },
  { key: "library", href: "/library", label: "Biblioteca" },
  { key: "hall-of-fame", href: "/hall-of-fame", label: "Salón de la Fama" },
  { key: "about", href: "/about", label: "Acerca de" },
];

function isActive(pathname: string, key: NavKey): boolean {
  switch (key) {
    case "home":
      return pathname === "/";
    case "library":
      // Biblioteca, detalle de juego y reproductor cuelgan de la biblioteca.
      return pathname === "/library" || pathname.startsWith("/games/");
    case "hall-of-fame":
      return pathname === "/hall-of-fame";
    case "about":
      return pathname === "/about";
    case "auth":
      return pathname === "/auth";
  }
}

export function Nav() {
  const pathname = usePathname();
  const { user, ready, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const cls = (key: NavKey) => (isActive(pathname, key) ? "active" : undefined);

  return (
    <>
      <nav className="av-nav">
        <Link href="/" className="logo" onClick={close}>
          <div className="logo-mark"></div>
          <div className="logo-text neon-cyan">
            ARCADE <span className="neon-magenta">VAULT</span>
          </div>
        </Link>
        <div className="links">
          {LINKS.map((l) => (
            <Link key={l.key} href={l.href} className={cls(l.key)}>
              {l.label}
            </Link>
          ))}
        </div>
        <div className="spacer"></div>
        <div className="coin-counter">
          <span className="coin"></span>
          <span>CRÉDITOS · 03</span>
        </div>
        {/* Oculto hasta leer localStorage para evitar el parpadeo "Iniciar Sesión" → nombre. */}
        <span style={{ visibility: ready ? "visible" : "hidden" }}>
          {user ? (
            <button type="button" className="btn ghost auth-btn" onClick={signOut}>
              {user.name} ▾
            </button>
          ) : (
            <Link href="/auth" className="btn auth-btn">
              Iniciar Sesión
            </Link>
          )}
        </span>
        <button
          type="button"
          className="btn ghost hamburger"
          onClick={() => setOpen(true)}
          aria-label="Menú"
        >
          ≡
        </button>
      </nav>

      <div className={"av-mobile-backdrop" + (open ? " open" : "")} onClick={close}></div>
      <aside className={"av-mobile-panel" + (open ? " open" : "")}>
        <div className="pixel neon-cyan" style={{ fontSize: 11, marginBottom: 16 }}>
          MENÚ
        </div>
        {LINKS.map((l) => (
          <Link key={l.key} href={l.href} className={cls(l.key)} onClick={close}>
            {l.label}
          </Link>
        ))}
        <Link href="/auth" className={cls("auth")} onClick={close}>
          {user ? "Cuenta" : "Iniciar Sesión"}
        </Link>
        <div style={{ flex: 1 }}></div>
        <div
          className="pixel"
          style={{ fontSize: 9, color: "var(--ink-faint)", letterSpacing: "0.16em" }}
        >
          CRÉDITOS · 03
        </div>
      </aside>
    </>
  );
}
