export interface TetrisSnapshot {
  score: number;
  level: number; // >= startLevel
  lines: number;
}

export interface TetrisCallbacks {
  /** Se llama cuando cambia score, level o lines (y al iniciar/reiniciar). */
  onChange: (s: TetrisSnapshot) => void;
  /** Se llama una sola vez por partida, cuando la pieza nueva no cabe. */
  onGameOver: (finalScore: number) => void;
}

export interface TetrisOptions {
  /** Nivel con el que empieza la partida, 1..15. */
  startLevel: number;
}
