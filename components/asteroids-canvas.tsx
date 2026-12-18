"use client";

import { useEffect, useRef } from "react";
import { AsteroidsGame } from "@/lib/games/asteroids/engine";
import type { GameCanvasProps } from "@/lib/games/registry";

/**
 * Monta el motor de Asteroides en un canvas. El motor se crea en `useEffect`
 * (nunca en el render) y se destruye en el cleanup, de modo que sobrevive al
 * doble montaje de Strict Mode sin duplicar bucles ni listeners.
 */
export function AsteroidsCanvas({ paused, stopped, runKey, onChange, onGameOver }: GameCanvasProps) {
  // `startLevel` del contrato común no se usa: Asteroides no tiene nivel inicial.
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<AsteroidsGame | null>(null);
  const lastRunKey = useRef(runKey);

  // Los callbacks se leen desde un ref para que el motor no capture versiones viejas.
  const callbacks = useRef({ onChange, onGameOver });
  useEffect(() => {
    callbacks.current = { onChange, onGameOver };
  });

  // Ciclo de vida del motor.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = new AsteroidsGame(canvas, {
      onChange: (s) => callbacks.current.onChange(s),
      onGameOver: (score) => callbacks.current.onGameOver(score),
    });
    gameRef.current = game;
    game.start();
    return () => {
      game.destroy();
      gameRef.current = null;
    };
  }, []);

  // Partida nueva.
  useEffect(() => {
    if (lastRunKey.current === runKey) return;
    lastRunKey.current = runKey;
    gameRef.current?.restart();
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
      className="asteroids-canvas"
      width={800}
      height={600}
      role="img"
      aria-label="Campo de juego de Asteroides"
    />
  );
}
