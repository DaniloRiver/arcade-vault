import type { ComponentType } from "react";
import { AsteroidsCanvas } from "@/components/asteroids-canvas";
import { BloqueBusterCanvas } from "@/components/bloque-buster-canvas";
import { TetrisCanvas } from "@/components/tetris-canvas";
import {
  START_LEVEL_MAX as BLOQUE_BUSTER_LEVEL_MAX,
  START_LEVEL_MIN as BLOQUE_BUSTER_LEVEL_MIN,
} from "@/lib/games/bloque-buster/constants";
import { START_LEVEL_MAX, START_LEVEL_MIN } from "@/lib/games/tetris/constants";

/** Lo que el HUD de la plataforma necesita de cualquier motor. */
export interface GameSnapshot {
  score: number;
  /** Si falta, el HUD oculta Vidas. */
  lives?: number;
  /** Si falta, el HUD oculta Nivel. */
  level?: number;
}

/** Props comunes de los componentes canvas de los juegos con motor real. */
export interface GameCanvasProps {
  /** true congela la partida (PAUSA); false la reanuda. */
  paused: boolean;
  /** true detiene la partida sin game over (botón FIN o modal abierto). */
  stopped: boolean;
  /** Al cambiar, empieza una partida nueva (JUGAR DE NUEVO). */
  runKey: number;
  /** Nivel con el que empieza la próxima partida; lo ignoran los juegos sin nivel inicial. */
  startLevel: number;
  onChange: (s: GameSnapshot) => void;
  onGameOver: (finalScore: number) => void;
}

/** Descriptor de un juego con motor real. */
export interface RealGame {
  Canvas: ComponentType<GameCanvasProps>;
  /** Leyenda de controles bajo el CRT. */
  controls: string;
  /** Si existe, el reproductor muestra el selector de nivel inicial. */
  startLevel?: { min: number; max: number };
}

/**
 * Juegos con motor real, por `id` del catálogo. Los que no estén aquí conservan
 * la partida simulada del reproductor. Alta de un juego: una entrada nueva.
 */
export const REAL_GAMES: Readonly<Record<string, RealGame>> = {
  rocas: {
    Canvas: AsteroidsCanvas,
    controls: "← → ROTAR · ↑ PROPULSAR · ESPACIO DISPARAR · P / ESC PAUSA",
  },
  tetris: {
    Canvas: TetrisCanvas,
    controls: "← → MOVER · ↑ / X ROTAR · ↓ BAJAR · ESPACIO CAÍDA · P / ESC PAUSA",
    startLevel: { min: START_LEVEL_MIN, max: START_LEVEL_MAX },
  },
  "bloque-buster": {
    Canvas: BloqueBusterCanvas,
    controls: "← → / RATÓN MOVER · P / ESC PAUSA",
    startLevel: { min: BLOQUE_BUSTER_LEVEL_MIN, max: BLOQUE_BUSTER_LEVEL_MAX },
  },
};
