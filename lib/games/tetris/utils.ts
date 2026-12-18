import { COLS, DROP_BASE_MS, DROP_MIN_MS, DROP_STEP_MS, ROWS, type Shape } from "./constants";

/** Tablero `ROWS × COLS`: 0 = vacío, 1–8 = tipo de pieza fijada. */
export type Cells = number[][];

export function createBoard(): Cells {
  return Array.from({ length: ROWS }, () => new Array<number>(COLS).fill(0));
}

/** Gira una matriz 90° en sentido horario (transpuesta + filas invertidas). */
export function rotateCW(shape: Shape): number[][] {
  const rows = shape.length;
  const cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array<number>(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      result[c][rows - 1 - r] = shape[r][c];
    }
  }
  return result;
}

/** Milisegundos entre caídas automáticas para un nivel: `max(100, 1000 − (nivel−1)×90)`. */
export function dropInterval(level: number): number {
  return Math.max(DROP_MIN_MS, DROP_BASE_MS - (level - 1) * DROP_STEP_MS);
}

/** Limita `v` al rango [min, max]. */
export const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

/** Entero aleatorio en [min, max], ambos incluidos. */
export const randInt = (min: number, max: number): number => min + Math.floor(Math.random() * (max - min + 1));
