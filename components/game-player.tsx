"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { submitScore } from "@/app/games/[id]/play/actions";
import { REAL_GAMES, type GameSnapshot } from "@/lib/games/registry";
import type { Game } from "@/lib/types";

const LIVES = 3;
const POINTS_PER_LEVEL = 2500;

/** Selector − N + del nivel inicial de la próxima partida. */
function LevelPicker({
  value,
  min,
  max,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="level-picker">
      <div className="l">Nivel inicial</div>
      <div className="row">
        <button
          type="button"
          className="btn ghost"
          aria-label="Bajar nivel inicial"
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
        >
          −
        </button>
        <span className="v" aria-live="polite">
          {String(value).padStart(2, "0")}
        </span>
        <button
          type="button"
          className="btn ghost"
          aria-label="Subir nivel inicial"
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
        >
          +
        </button>
      </div>
      <div className="note">SE APLICA A LA PRÓXIMA PARTIDA</div>
    </div>
  );
}

export function GamePlayer({ game }: { game: Game }) {
  const { user, saveScore } = useAuth();
  // Juegos con motor real (registro); el resto sigue con la partida simulada.
  const real = REAL_GAMES[game.id];
  const isReal = real !== undefined;
  const [score, setScore] = useState(0);
  // Vidas y nivel de un motor real: undefined si el juego no los tiene (el HUD los oculta).
  const [engineLives, setEngineLives] = useState<number | undefined>(undefined);
  const [engineLevel, setEngineLevel] = useState<number | undefined>(undefined);
  // false hasta el primer snapshot del motor: se reserva el hueco del HUD para que no salte.
  const [engineReady, setEngineReady] = useState(false);
  const [startLevel, setStartLevel] = useState(real?.startLevel?.min ?? 1);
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
  const lives = isReal ? engineLives : LIVES;
  const level = isReal ? engineLevel : 1 + Math.floor(score / POINTS_PER_LEVEL);
  const Canvas = real?.Canvas;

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

  const handleEngineChange = useCallback((s: GameSnapshot) => {
    setScore(s.score);
    setEngineLives(s.lives);
    setEngineLevel(s.level);
    setEngineReady(true);
  }, []);

  const handleGameOver = useCallback((finalScore: number) => {
    setScore(finalScore);
    setOver(true);
  }, []);

  const restart = () => {
    // Vidas y nivel los repone el motor con su primer snapshot al reiniciar.
    setScore(0);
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
            <div className="v" style={{ color: "var(--ink)" }}>
              {name}
            </div>
          </div>
          <div className="hud-stat">
            <div className="l">Puntuación</div>
            <div className="v">{score.toLocaleString("es-ES")}</div>
          </div>
          {isReal && !engineReady ? (
            <div className="hud-stat lives" style={{ visibility: "hidden" }} aria-hidden="true">
              <div className="l">Vidas</div>
              <div className="v">♥ ♥ ♥</div>
            </div>
          ) : (
            lives !== undefined && (
              <div className="hud-stat lives">
                <div className="l">Vidas</div>
                <div className="v">{Array(lives).fill("♥").join(" ") || "—"}</div>
              </div>
            )
          )}
          {isReal && !engineReady ? (
            <div className="hud-stat level" style={{ visibility: "hidden" }} aria-hidden="true">
              <div className="l">Nivel</div>
              <div className="v">01</div>
            </div>
          ) : (
            level !== undefined && (
              <div className="hud-stat level">
                <div className="l">Nivel</div>
                <div className="v">{String(level).padStart(2, "0")}</div>
              </div>
            )
          )}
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
          {Canvas ? (
            <Canvas
              paused={paused}
              stopped={over}
              runKey={runKey}
              startLevel={startLevel}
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
                <div className="pixel neon-yellow" style={{ fontSize: 22 }}>
                  EN PAUSA
                </div>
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
                {real?.startLevel && (
                  <LevelPicker
                    value={startLevel}
                    min={real.startLevel.min}
                    max={real.startLevel.max}
                    onChange={setStartLevel}
                  />
                )}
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

      {real && (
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
          {real.controls}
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
            {real?.startLevel && (
              <LevelPicker
                value={startLevel}
                min={real.startLevel.min}
                max={real.startLevel.max}
                onChange={setStartLevel}
              />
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
