"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AsteroidsCanvas } from "@/components/asteroids-canvas";
import { useAuth } from "@/components/auth-provider";
import { submitScore } from "@/app/games/[id]/play/actions";
import type { AsteroidsSnapshot } from "@/lib/games/asteroids/types";
import type { Game } from "@/lib/types";

const LIVES = 3;
const POINTS_PER_LEVEL = 2500;
/** Juegos con motor real; el resto sigue con la partida simulada. */
const REAL_GAME_ID = "rocas";

export function GamePlayer({ game }: { game: Game }) {
  const { user, saveScore } = useAuth();
  const isReal = game.id === REAL_GAME_ID;
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [engineLevel, setEngineLevel] = useState(1);
  const [runKey, setRunKey] = useState(0);
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  // null = el jugador aún no editó el nombre; se usa el del usuario (o INVITADO).
  const [nameEdit, setNameEdit] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  // El respaldo local se escribe una sola vez por partida, aunque se reintente el envío.
  const localSaved = useRef(false);

  const name = nameEdit ?? user?.name ?? "INVITADO";
  const level = isReal ? engineLevel : 1 + Math.floor(score / POINTS_PER_LEVEL);

  // Puntuación simulada para los juegos que aún no tienen motor real.
  useEffect(() => {
    if (isReal || over || paused) return;
    const t = setInterval(() => setScore((s) => s + Math.floor(10 + Math.random() * 90)), 220);
    return () => clearInterval(t);
  }, [isReal, over, paused]);

  // Atajo de pausa (P / Esc) del juego real; el modal de fin de partida lo desactiva.
  useEffect(() => {
    if (!isReal || over) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || (e.code !== "KeyP" && e.code !== "Escape")) return;
      e.preventDefault();
      setPaused((p) => !p);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isReal, over]);

  const handleEngineChange = useCallback((s: AsteroidsSnapshot) => {
    setScore(s.score);
    setLives(s.lives);
    setEngineLevel(s.level);
  }, []);

  const handleGameOver = useCallback((finalScore: number) => {
    setScore(finalScore);
    setOver(true);
  }, []);

  const restart = () => {
    setScore(0);
    setLives(LIVES);
    setEngineLevel(1);
    setRunKey((k) => k + 1);
    setPaused(false);
    setOver(false);
    setSaved(false);
    setSaving(false);
    setSaveError(null);
    localSaved.current = false;
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setSaveError(null);

    if (!localSaved.current) {
      saveScore({ game: game.id, score, name });
      localSaved.current = true;
    }

    try {
      const result = await submitScore({ game: game.id, score, name });
      if (result.ok) setSaved(true);
      else setSaveError(result.error);
    } catch {
      setSaveError("No pudimos guardar tu puntuación. Comprueba tu conexión e inténtalo de nuevo.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="av-player fade-in">
      <div className="player-hud">
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div className="hud-stat">
            <div className="l">Jugador</div>
            <div className="v" style={{ color: "var(--ink)" }}>{name}</div>
          </div>
          <div className="hud-stat">
            <div className="l">Puntuación</div>
            <div className="v">{score.toLocaleString("es-ES")}</div>
          </div>
          <div className="hud-stat lives">
            <div className="l">Vidas</div>
            <div className="v">{Array(lives).fill("♥").join(" ") || "—"}</div>
          </div>
          <div className="hud-stat level">
            <div className="l">Nivel</div>
            <div className="v">{String(level).padStart(2, "0")}</div>
          </div>
        </div>
        <div className="hud-actions">
          <button type="button" className="btn yellow" onClick={() => setPaused((p) => !p)}>
            {paused ? "REANUDAR" : "PAUSA"}
          </button>
          <button type="button" className="btn magenta" onClick={() => setOver(true)}>
            FIN
          </button>
          <Link href={`/games/${game.id}`} className="btn ghost">
            SALIR
          </Link>
        </div>
      </div>

      <div className="crt">
        <div className="crt-screen">
          {isReal ? (
            <AsteroidsCanvas
              paused={paused}
              stopped={over}
              runKey={runKey}
              onChange={handleEngineChange}
              onGameOver={handleGameOver}
            />
          ) : (
            <div className="game-arena">
              <div className="grid-floor"></div>
              <div className="enemy e1"></div>
              <div className="enemy e2"></div>
              <div className="enemy e3"></div>
              <div className="player-ship"></div>
            </div>
          )}
          {paused && (
            <div className="crt-content" style={{ background: "rgba(0,0,0,0.6)", zIndex: 5 }}>
              <div>
                <div className="pixel neon-yellow" style={{ fontSize: 22 }}>EN PAUSA</div>
                <div
                  className="mono"
                  style={{
                    fontSize: 11,
                    color: "var(--ink-dim)",
                    marginTop: 10,
                    letterSpacing: "0.16em",
                  }}
                >
                  PULSA REANUDAR PARA CONTINUAR
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="crt-bottom">
          <span className="led">SEÑAL OK</span>
          <span>{game.title} · CRT-83 · 60 HZ</span>
          <span>CARGA · 1MB</span>
        </div>
      </div>

      {isReal && (
        <div
          className="mono controls-hint"
          style={{
            marginTop: 14,
            fontSize: 11,
            color: "var(--ink-dim)",
            letterSpacing: "0.16em",
            textAlign: "center",
          }}
        >
          ← → ROTAR · ↑ PROPULSAR · ESPACIO DISPARAR · P / ESC PAUSA
        </div>
      )}

      {isReal && (
        <div className="keyboard-notice" role="note">
          ESTE JUEGO REQUIERE TECLADO. JUÉGALO EN UN ORDENADOR.
        </div>
      )}

      {over && (
        <div className="modal-bd">
          <div className="modal">
            <h2>FIN DEL JUEGO</h2>
            <div className="final-label">PUNTUACIÓN FINAL</div>
            <div className="final">{score.toLocaleString("es-ES")}</div>
            {!saved ? (
              <div className="input-row">
                <input
                  value={name}
                  onChange={(e) => setNameEdit(e.target.value.toUpperCase().slice(0, 10))}
                  placeholder="TUS INICIALES"
                />
                <button type="button" className="btn yellow" onClick={handleSave} disabled={saving}>
                  {saving ? "GUARDANDO…" : "GUARDAR PUNTUACIÓN"}
                </button>
              </div>
            ) : (
              <div className="toast-saved">▸ PUNTUACIÓN GUARDADA_</div>
            )}
            {saveError && (
              <div
                role="alert"
                className="mono"
                style={{ color: "var(--magenta)", fontSize: 11, letterSpacing: "0.12em", marginTop: 10 }}
              >
                ▸ {saveError}
              </div>
            )}
            <div className="actions">
              <button type="button" className="btn" onClick={restart}>
                JUGAR DE NUEVO
              </button>
              <Link href="/library" className="btn magenta">
                VOLVER AL VAULT
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
