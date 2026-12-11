"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { SavedScore, User } from "@/lib/types";

const USER_KEY = "av_user";
const SCORES_KEY = "av_scores";

interface AuthContextValue {
  /** Usuario simulado; null si no hay sesión (invitado). */
  user: User | null;
  /** true cuando ya se leyó localStorage tras montar. */
  ready: boolean;
  /** Inicia sesión simulada. Con null se juega como invitado. */
  login: (user: User | null) => void;
  signOut: () => void;
  saveScore: (entry: Omit<SavedScore, "at">) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object" && typeof (parsed as User).name === "string") {
      return { name: (parsed as User).name };
    }
  } catch {
    // localStorage no disponible o JSON corrupto: se trabaja sin persistir.
  }
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // El render inicial siempre es "sin sesión" para evitar errores de hidratación.
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lectura única tras montar (localStorage solo existe en el cliente)
    setUser(readUser());
    setReady(true);
  }, []);

  const login = useCallback((next: User | null) => {
    setUser(next);
    try {
      if (next) localStorage.setItem(USER_KEY, JSON.stringify(next));
      else localStorage.removeItem(USER_KEY);
    } catch {}
  }, []);

  const signOut = useCallback(() => {
    setUser(null);
    try {
      localStorage.removeItem(USER_KEY);
    } catch {}
  }, []);

  const saveScore = useCallback((entry: Omit<SavedScore, "at">) => {
    try {
      const raw = localStorage.getItem(SCORES_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      const all: SavedScore[] = Array.isArray(parsed) ? parsed : [];
      all.push({ ...entry, at: Date.now() });
      localStorage.setItem(SCORES_KEY, JSON.stringify(all));
    } catch {}
  }, []);

  const value = useMemo(
    () => ({ user, ready, login, signOut, saveScore }),
    [user, ready, login, signOut, saveScore],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}
