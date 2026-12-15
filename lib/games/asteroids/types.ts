export interface AsteroidsSnapshot {
  score: number;
  lives: number; // 0..3
  level: number; // >= 1
}

export interface AsteroidsCallbacks {
  /** Se llama cuando cambia score, lives o level (y al iniciar/reiniciar). */
  onChange: (s: AsteroidsSnapshot) => void;
  /** Se llama una sola vez por partida, al perder la última vida. */
  onGameOver: (finalScore: number) => void;
}
