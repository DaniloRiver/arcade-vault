import { BLOCK, COLORS, COLS, GRID_LINE_COLOR, KICKS, PIECES, PIECE_TYPES, ROWS, type Shape } from "./constants";
import { type Cells, createBoard, randInt, rotateCW } from "./utils";

/**
 * Dibuja un bloque con el aspecto «retro» del original: cuadrado plano con un
 * brillo en el borde superior. `(x, y)` son coordenadas de celda y `(ox, oy)` el
 * origen en píxeles del tablero o del panel donde se dibuja.
 */
export function drawBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  colorIndex: number,
  size: number,
  ox = 0,
  oy = 0,
  alpha = 1,
): void {
  if (!colorIndex) return;
  const color = COLORS[colorIndex];
  if (!color) return;
  const px = ox + x * size;
  const py = oy + y * size;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(px + 1, py + 1, size - 2, size - 2);
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(px + 1, py + 1, size - 2, 4);
  ctx.globalAlpha = 1;
}

/** Pieza en juego: tipo, matriz y posición (celda superior izquierda de la matriz). */
export class Piece {
  shape: number[][];

  constructor(
    readonly type: number,
    public x: number,
    public y: number,
    shape: Shape,
  ) {
    this.shape = shape.map((row) => [...row]);
  }

  /** Pieza aleatoria (uniforme entre los 8 tipos) centrada arriba del tablero. */
  static random(): Piece {
    const type = randInt(1, PIECE_TYPES);
    const shape = PIECES[type] as Shape;
    return new Piece(type, Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), 0, shape);
  }

  /** Recorre las celdas ocupadas de la matriz con su posición en el tablero. */
  private cells(y: number = this.y): { x: number; y: number; v: number }[] {
    const out: { x: number; y: number; v: number }[] = [];
    for (let r = 0; r < this.shape.length; r++) {
      for (let c = 0; c < this.shape[r].length; c++) {
        const v = this.shape[r][c];
        if (v) out.push({ x: this.x + c, y: y + r, v });
      }
    }
    return out;
  }

  /** Dibuja la pieza sobre el tablero. Con `y` y `alpha` sirve también de fantasma. */
  draw(ctx: CanvasRenderingContext2D, ox: number, oy: number, alpha = 1, y: number = this.y): void {
    for (const cell of this.cells(y)) {
      drawBlock(ctx, cell.x, cell.y, cell.v, BLOCK, ox, oy, alpha);
    }
  }

  /** Dibuja la pieza centrada en una cuadrícula de 4×4 celdas (vista previa). */
  drawPreview(ctx: CanvasRenderingContext2D, ox: number, oy: number, size: number = BLOCK): void {
    const offX = Math.floor((4 - this.shape[0].length) / 2);
    const offY = Math.floor((4 - this.shape.length) / 2);
    for (let r = 0; r < this.shape.length; r++) {
      for (let c = 0; c < this.shape[r].length; c++) {
        drawBlock(ctx, offX + c, offY + r, this.shape[r][c], size, ox, oy);
      }
    }
  }
}

/** Tablero `ROWS × COLS` con las piezas ya fijadas. */
export class Board {
  cells: Cells = createBoard();

  reset(): void {
    this.cells = createBoard();
  }

  /** True si la matriz, colocada en `(ox, oy)`, sale del tablero o solapa bloques fijados. */
  collide(shape: Shape, ox: number, oy: number): boolean {
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue;
        const nx = ox + c;
        const ny = oy + r;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
        if (ny >= 0 && this.cells[ny][nx]) return true;
      }
    }
    return false;
  }

  /** True si la pieza puede moverse `(dx, dy)` celdas. */
  canMove(piece: Piece, dx: number, dy: number): boolean {
    return !this.collide(piece.shape, piece.x + dx, piece.y + dy);
  }

  /** Gira la pieza en sentido horario probando los wall kicks; si ninguno cabe, no gira. */
  tryRotate(piece: Piece): boolean {
    const rotated = rotateCW(piece.shape);
    for (const kick of KICKS) {
      if (!this.collide(rotated, piece.x + kick, piece.y)) {
        piece.shape = rotated;
        piece.x += kick;
        return true;
      }
    }
    return false;
  }

  /** Fija la pieza en el tablero. */
  merge(piece: Piece): void {
    for (let r = 0; r < piece.shape.length; r++) {
      for (let c = 0; c < piece.shape[r].length; c++) {
        const v = piece.shape[r][c];
        const row = this.cells[piece.y + r];
        if (v && row) row[piece.x + c] = v;
      }
    }
  }

  /** Elimina las filas completas (de abajo arriba) y devuelve cuántas fueron. */
  clearLines(): number {
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (this.cells[r].every((v) => v !== 0)) {
        this.cells.splice(r, 1);
        this.cells.unshift(new Array<number>(COLS).fill(0));
        cleared++;
        r++; // la fila que bajó ocupa ahora este índice: se vuelve a comprobar
      }
    }
    return cleared;
  }

  /** Fila a la que llegaría la pieza si cayera en vertical hasta chocar. */
  ghostY(piece: Piece): number {
    let gy = piece.y;
    while (!this.collide(piece.shape, piece.x, gy + 1)) gy++;
    return gy;
  }

  /** Dibuja la rejilla y los bloques fijados. `(ox, oy)` es la esquina del tablero. */
  draw(ctx: CanvasRenderingContext2D, ox: number, oy: number): void {
    ctx.strokeStyle = GRID_LINE_COLOR;
    ctx.lineWidth = 0.5;
    for (let c = 1; c < COLS; c++) {
      ctx.beginPath();
      ctx.moveTo(ox + c * BLOCK, oy);
      ctx.lineTo(ox + c * BLOCK, oy + ROWS * BLOCK);
      ctx.stroke();
    }
    for (let r = 1; r < ROWS; r++) {
      ctx.beginPath();
      ctx.moveTo(ox, oy + r * BLOCK);
      ctx.lineTo(ox + COLS * BLOCK, oy + r * BLOCK);
      ctx.stroke();
    }
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        drawBlock(ctx, c, r, this.cells[r][c], BLOCK, ox, oy);
      }
    }
  }
}
