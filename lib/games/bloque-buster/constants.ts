// Resolución lógica del canvas (se escala por CSS, 4:3 como el CRT).
export const W = 800;
export const H = 600;

// Paleta: sprite de 162×14 dibujado escalado a 81×14, como el original.
export const PADDLE_W = 81;
export const PADDLE_H = 14;
export const PADDLE_Y = 560;
export const PADDLE_SPEED = 400; // px/s

// Pelota.
export const BALL_SIZE = 16;
export const BASE_BALL_VX = 200;
export const BASE_BALL_VY = -300;
/** Tolerancia (px) para el rebote contra la paleta. */
export const PADDLE_TOLERANCE = 8;

// Bloques: rejilla 10×6 de 64×24, centrada en horizontal.
export const BLOCK_COLS = 10;
export const BLOCK_ROWS = 6;
export const BLOCK_W = 64;
export const BLOCK_H = 24;
export const BLOCKS_ORIGIN_X = (W - BLOCK_COLS * BLOCK_W) / 2; // 80
export const BLOCKS_ORIGIN_Y = 80;
export const BLOCK_SCORE = 10;

export const EXPLOSION_DURATION = 150; // ms
/** Tope del paso de tiempo (s), como en Asteroides; el original no lo tiene. */
export const MAX_DT = 0.05;

export const LIVES = 3;
export const START_LEVEL_MIN = 1;
export const START_LEVEL_MAX = 5;

export type BlockColor = "red" | "yellow" | "cyan" | "magenta" | "hotpink" | "green" | "gray";

export interface SpriteRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

/** Color de respaldo (rectángulos) si el spritesheet no carga. */
export const FALLBACK_COLORS: Record<BlockColor, string> = {
  red: "#e53935",
  yellow: "#fdd835",
  cyan: "#26c6da",
  magenta: "#ab47bc",
  hotpink: "#ff4081",
  green: "#43a047",
  gray: "#9e9e9e",
};

export const SPRITES: {
  paddle: SpriteRect;
  ball: SpriteRect;
  blocks: Record<BlockColor, SpriteRect>;
} = {
  paddle: { sx: 32, sy: 112, sw: 162, sh: 14 },
  ball: { sx: 32, sy: 32, sw: 16, sh: 16 },
  blocks: {
    gray: { sx: 32, sy: 288, sw: 32, sh: 16 },
    red: { sx: 32, sy: 176, sw: 32, sh: 16 },
    yellow: { sx: 32, sy: 240, sw: 32, sh: 16 },
    cyan: { sx: 32, sy: 192, sw: 32, sh: 16 },
    magenta: { sx: 32, sy: 224, sw: 32, sh: 16 },
    hotpink: { sx: 32, sy: 256, sw: 32, sh: 16 },
    green: { sx: 32, sy: 208, sw: 32, sh: 16 },
  },
};

const explosionRow = (sy: number): SpriteRect[] =>
  [256, 288, 320, 352].map((sx) => ({ sx, sy, sw: 32, sh: 16 }));

// 4 frames por color. El gris usa los del rojo.
export const EXPLOSION_FRAMES: Record<BlockColor, SpriteRect[]> = {
  red: explosionRow(176),
  cyan: explosionRow(192),
  green: explosionRow(208),
  magenta: explosionRow(224),
  yellow: explosionRow(240),
  hotpink: explosionRow(256),
  gray: explosionRow(176),
};
