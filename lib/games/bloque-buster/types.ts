export interface BloqueBusterSnapshot {
  score: number;
  lives: number; // 3..0
  level: number; // 1..5
}

export interface BloqueBusterCallbacks {
  /** Se llama cuando cambia score, lives o level (y al iniciar/reiniciar). */
  onChange: (s: BloqueBusterSnapshot) => void;
  /** Se llama una sola vez por partida: 0 vidas o nivel 5 limpiado. */
  onGameOver: (finalScore: number) => void;
}

export interface BloqueBusterOptions {
  /** Nivel con el que empieza la partida, 1..5. */
  startLevel: number;
}
