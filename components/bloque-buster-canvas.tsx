"use client";

import { useEffect, useRef } from "react";
import { BloqueBusterGame } from "@/lib/games/bloque-buster/engine";
import type { BloqueBusterCallbacks } from "@/lib/games/bloque-buster/types";

interface BloqueBusterCanvasProps extends BloqueBusterCallbacks {
  /** true congela la partida (PAUSA); false la reanuda. */
  paused: boolean;
  /** true detiene la partida sin game over (botón FIN o modal abierto). */
  stopped: boolean;
  /** Al cambiar, empieza una partida nueva (JUGAR DE NUEVO). */
  runKey: number;
  /** Nivel con el que empieza la próxima partida (1..5); no afecta a la que está en curso. */
  startLevel: number;
}

/**
 * Monta el motor de Bloque Buster en un canvas. El motor se crea en `useEffect`
 * (nunca en el render) y se destruye en el cleanup, de modo que sobrevive al
 * doble montaje de Strict Mode y a que `<Activity>` oculte la ruta sin duplicar
 * bucles ni listeners.
 */
export function BloqueBusterCanvas({ paused, stopped, runKey, startLevel, onChange, onGameOver }: BloqueBusterCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<BloqueBusterGame | null>(null);
  const lastRunKey = useRef(runKey);

  // Los callbacks y el nivel inicial se leen desde un ref para que el motor no capture versiones viejas.
  const latest = useRef({ onChange, onGameOver, startLevel });
  useEffect(() => {
    latest.current = { onChange, onGameOver, startLevel };
  });

  // Ciclo de vida del motor.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = new BloqueBusterGame(canvas, {
      onChange: (s) => latest.current.onChange(s),
      onGameOver: (score) => latest.current.onGameOver(score),
    });
    gameRef.current = game;
    game.start({ startLevel: latest.current.startLevel });
    return () => {
      game.destroy();
      gameRef.current = null;
    };
  }, []);

  // Partida nueva.
  useEffect(() => {
    if (lastRunKey.current === runKey) return;
    lastRunKey.current = runKey;
    gameRef.current?.restart({ startLevel: latest.current.startLevel });
  }, [runKey]);

  // Pausa.
  useEffect(() => {
    const game = gameRef.current;
    if (!game) return;
    if (paused) game.pause();
    else game.resume();
  }, [paused]);

  // FIN / modal abierto.
  useEffect(() => {
    if (stopped) gameRef.current?.stop();
  }, [stopped]);

  return (
    <canvas
      ref={canvasRef}
      className="bloque-buster-canvas"
      width={800}
      height={600}
      role="img"
      aria-label="Campo de juego de Bloque Buster"
    />
  );
}
