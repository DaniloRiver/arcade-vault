export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Colisión entre dos rectángulos alineados a los ejes (bordes que solo se tocan no cuentan). */
export function collideAABB(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Limita `v` al rango [min, max]. */
export const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));
