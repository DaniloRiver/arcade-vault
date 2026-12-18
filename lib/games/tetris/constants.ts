// Tablero: 10×20 celdas de 30 px (300×600), como el original.
export const COLS = 10;
export const ROWS = 20;
export const BLOCK = 30;

// Dimensiones lógicas del canvas (el canvas se escala por CSS, 4:3 como el CRT).
export const W = 800;
export const H = 600;

// Disposición dentro del canvas: tablero a la izquierda y panel a su derecha,
// todo el conjunto (160 + 300 + 20 + 160 = 640 px) centrado en los 800 px.
export const BOARD_X = 160;
export const BOARD_Y = 0;
export const PANEL_X = BOARD_X + COLS * BLOCK + 20; // 480
export const PANEL_W = 160;

// Colores por tipo de pieza (índice = tipo; 0 = celda vacía). Skin «retro» del original.
export const COLORS: readonly (string | null)[] = [
  null,
  "#4dd0e1", // I - cyan
  "#ffd54f", // O - amarillo
  "#ba68c8", // T - morado
  "#81c784", // S - verde
  "#e57373", // Z - rojo
  "#90caf9", // J - azul pálido
  "#ffb74d", // L - naranja
  "#9e9e9e", // N - tuerca (gris metálico)
];

export const GRID_LINE_COLOR = "#22222e";

/** Matriz de una pieza: 0 = vacío, 1–8 = tipo de pieza. */
export type Shape = readonly (readonly number[])[];

// Piezas indexadas por tipo. El tipo 8 (N, «tuerca» con hueco) no está en el README
// del original pero sí en game.js, así que se conserva.
export const PIECES: readonly (Shape | null)[] = [
  null,
  [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ], // I
  [
    [2, 2],
    [2, 2],
  ], // O
  [
    [0, 3, 0],
    [3, 3, 3],
    [0, 0, 0],
  ], // T
  [
    [0, 4, 4],
    [4, 4, 0],
    [0, 0, 0],
  ], // S
  [
    [5, 5, 0],
    [0, 5, 5],
    [0, 0, 0],
  ], // Z
  [
    [6, 0, 0],
    [6, 6, 6],
    [0, 0, 0],
  ], // J
  [
    [0, 0, 7],
    [7, 7, 7],
    [0, 0, 0],
  ], // L
  [
    [8, 8, 8],
    [8, 0, 8],
    [8, 8, 8],
  ], // N (tuerca)
];

/** Número de tipos de pieza (1..PIECE_TYPES). */
export const PIECE_TYPES = PIECES.length - 1;

// Puntos por 1, 2, 3 o 4 líneas a la vez; se multiplica por el nivel vigente.
export const LINE_SCORES = [0, 100, 300, 500, 800] as const;
export const SOFT_DROP_POINTS = 1; // por fila
export const HARD_DROP_POINTS = 2; // por celda recorrida

// Rotación: desplazamientos horizontales que se prueban en orden (wall kicks).
export const KICKS = [0, -1, 1, -2, 2] as const;

// Nivel y velocidad.
export const LINES_PER_LEVEL = 10;
export const START_LEVEL_MIN = 1;
export const START_LEVEL_MAX = 15;
export const DROP_BASE_MS = 1000;
export const DROP_STEP_MS = 90;
export const DROP_MIN_MS = 100;

// Pieza fantasma.
export const GHOST_ALPHA = 0.2;

// Tope de dt por frame (ms), evita saltos tras pausas o pestañas en segundo plano.
export const MAX_DT = 100;
