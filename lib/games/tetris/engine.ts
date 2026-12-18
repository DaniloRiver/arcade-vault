import {
  BLOCK,
  BOARD_X,
  BOARD_Y,
  COLS,
  GHOST_ALPHA,
  H,
  HARD_DROP_POINTS,
  LINES_PER_LEVEL,
  LINE_SCORES,
  MAX_DT,
  PANEL_W,
  PANEL_X,
  ROWS,
  SOFT_DROP_POINTS,
  START_LEVEL_MAX,
  START_LEVEL_MIN,
  W,
} from "./constants";
import { Board, Piece } from "./entities";
import { type Action, Input } from "./input";
import type { TetrisCallbacks, TetrisOptions, TetrisSnapshot } from "./types";
import { clamp, dropInterval } from "./utils";

/** Estado interno de la partida. */
type GameState = "playing" | "gameover";

/** Estado del motor (bucle y listeners). */
type Status = "idle" | "running" | "paused" | "stopped" | "destroyed";

const FONT = '"Courier New", Courier, monospace';
const LABEL_COLOR = "#8a8aa8";
const VALUE_COLOR = "#7aa2f7";
const FRAME_COLOR = "#2a2a3a";

/**
 * Motor de Tetris. No depende de React: recibe un canvas y avisa a la
 * plataforma con callbacks. Portado de `references/started-games/03-tetris`.
 */
export class TetrisGame {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly input = new Input();
  private readonly board = new Board();

  private status: Status = "idle";
  private raf = 0;
  private lastTime: number | null = null;

  private current = Piece.random();
  private next = Piece.random();
  private score = 0;
  private lines = 0;
  private level = 1;
  private startLevel = 1;
  private state: GameState = "playing";
  private dropAccum = 0;
  private interval = dropInterval(1);
  private combo = 0;
  private maxCombo = 0;
  private gameOverFired = false;
  private lastEmitted: TetrisSnapshot | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly cb: TetrisCallbacks,
  ) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Tetris: no se pudo obtener el contexto 2D del canvas");
    this.ctx = ctx;
    canvas.width = W;
    canvas.height = H;
    this.input.onAction(this.onAction);
  }

  // ── API pública ─────────────────────────────────────────────────────────────

  /** Inicia una partida nueva y arranca el bucle y los listeners. */
  start(opts: TetrisOptions): void {
    if (this.status === "destroyed" || this.status === "running") return;
    this.input.attach();
    this.initGame(opts);
    this.run();
  }

  /** Nueva partida (JUGAR DE NUEVO). Funciona tras game over, FIN o pausa. */
  restart(opts: TetrisOptions): void {
    if (this.status === "destroyed") return;
    this.input.attach();
    this.initGame(opts);
    this.run();
  }

  pause(): void {
    if (this.status !== "running") return;
    this.status = "paused";
    this.halt();
    this.input.setActive(false);
  }

  /** Reanuda sin salto de dt: se descarta la referencia de tiempo anterior. */
  resume(): void {
    if (this.status !== "paused") return;
    this.run();
  }

  /** Detiene el bucle sin disparar `onGameOver` (botón FIN). */
  stop(): void {
    if (this.status === "destroyed" || this.status === "stopped") return;
    this.status = "stopped";
    this.halt();
    this.input.setActive(false);
  }

  /** Cancela el bucle y quita los listeners. Idempotente. */
  destroy(): void {
    if (this.status === "destroyed") return;
    this.status = "destroyed";
    this.halt();
    this.input.detach();
  }

  // ── Bucle ───────────────────────────────────────────────────────────────────

  private run(): void {
    this.halt();
    this.status = "running";
    this.lastTime = null;
    this.input.setActive(this.state === "playing");
    this.draw();
    this.raf = requestAnimationFrame(this.loop);
  }

  private halt(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private loop = (ts: number): void => {
    this.raf = 0;
    if (this.status !== "running") return;

    const dt = this.lastTime === null ? 0 : Math.min(ts - this.lastTime, MAX_DT);
    this.lastTime = ts;

    this.dropAccum += dt;
    if (this.dropAccum >= this.interval) {
      this.dropAccum = 0;
      if (this.board.canMove(this.current, 0, 1)) this.current.y++;
      else this.lockPiece();
    }

    this.afterStep();

    // Los callbacks pueden haber pausado, detenido o destruido el motor.
    if (this.status === "running") this.raf = requestAnimationFrame(this.loop);
  };

  /** Cierra un paso (frame o acción): dibuja, avisa del cambio y, si toca, del fin de partida. */
  private afterStep(): void {
    this.draw();
    this.emitChange();
    this.fireGameOver();
  }

  // ── Estado ──────────────────────────────────────────────────────────────────

  private initGame(opts: TetrisOptions): void {
    this.startLevel = clamp(Math.trunc(opts.startLevel) || START_LEVEL_MIN, START_LEVEL_MIN, START_LEVEL_MAX);
    this.board.reset();
    this.score = 0;
    this.lines = 0;
    this.level = this.startLevel;
    this.state = "playing";
    this.interval = dropInterval(this.level);
    this.dropAccum = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.gameOverFired = false;
    this.lastEmitted = null;
    this.next = Piece.random();
    this.spawn();
    this.emitChange();
  }

  /** La pieza «siguiente» pasa a ser la actual; si no cabe, termina la partida. */
  private spawn(): void {
    this.current = this.next;
    this.next = Piece.random();
    if (this.board.collide(this.current.shape, this.current.x, this.current.y)) {
      this.state = "gameover";
      this.input.setActive(false);
    }
  }

  private lockPiece(): void {
    this.board.merge(this.current);
    this.clearLines();
    this.spawn();
  }

  private clearLines(): void {
    const cleared = this.board.clearLines();
    if (!cleared) {
      this.combo = 0;
      return;
    }
    // La puntuación usa el nivel vigente antes de subir, como el original.
    this.score += (LINE_SCORES[cleared] ?? 0) * this.level;
    this.lines += cleared;
    // El original calculaba `floor(líneas/10) + 1` y bajaba el nivel inicial elegido.
    this.level = this.startLevel + Math.floor(this.lines / LINES_PER_LEVEL);
    this.interval = dropInterval(this.level);
    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
  }

  private emitChange(): void {
    const prev = this.lastEmitted;
    if (prev && prev.score === this.score && prev.level === this.level && prev.lines === this.lines) {
      return;
    }
    this.lastEmitted = { score: this.score, level: this.level, lines: this.lines };
    this.cb.onChange(this.lastEmitted);
  }

  /** Dispara `onGameOver` una sola vez, tras notificar el último cambio, y detiene el bucle. */
  private fireGameOver(): void {
    if (this.state !== "gameover" || this.gameOverFired) return;
    this.gameOverFired = true;
    this.status = "stopped";
    this.halt();
    this.input.setActive(false);
    this.cb.onGameOver(this.score);
  }

  // ── Acciones del jugador ────────────────────────────────────────────────────

  private onAction = (action: Action): void => {
    if (this.status !== "running" || this.state !== "playing") return;

    switch (action) {
      case "left":
        if (this.board.canMove(this.current, -1, 0)) this.current.x--;
        break;
      case "right":
        if (this.board.canMove(this.current, 1, 0)) this.current.x++;
        break;
      case "down":
        if (this.board.canMove(this.current, 0, 1)) {
          this.current.y++;
          this.score += SOFT_DROP_POINTS;
        } else {
          this.lockPiece();
        }
        break;
      case "rotate":
        this.board.tryRotate(this.current);
        break;
      case "hardDrop": {
        const gy = this.board.ghostY(this.current);
        this.score += (gy - this.current.y) * HARD_DROP_POINTS;
        this.current.y = gy;
        this.lockPiece();
        break;
      }
    }

    this.afterStep();
  };

  // ── Dibujo ──────────────────────────────────────────────────────────────────

  private draw(): void {
    const { ctx } = this;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);

    // Tablero
    this.board.draw(ctx, BOARD_X, BOARD_Y);
    ctx.strokeStyle = FRAME_COLOR;
    ctx.lineWidth = 1;
    ctx.strokeRect(BOARD_X - 0.5, BOARD_Y + 0.5, COLS * BLOCK + 1, ROWS * BLOCK - 1);

    // Con la partida terminada la pieza nueva solapa bloques: no se dibuja.
    if (this.state === "playing") {
      const gy = this.board.ghostY(this.current);
      this.current.draw(ctx, BOARD_X, BOARD_Y, GHOST_ALPHA, gy);
      this.current.draw(ctx, BOARD_X, BOARD_Y);
    }

    this.drawPanel();
  }

  /** Panel derecho: líneas, siguiente pieza y combo. Puntuación y nivel van en el HUD de la plataforma. */
  private drawPanel(): void {
    const { ctx } = this;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";

    this.label("LÍNEAS", PANEL_X, 28);
    this.value(String(this.lines), PANEL_X, 66, 30);

    this.label("SIGUIENTE", PANEL_X, 126);
    const previewY = 140;
    ctx.strokeStyle = FRAME_COLOR;
    ctx.lineWidth = 1;
    ctx.strokeRect(PANEL_X + 0.5, previewY + 0.5, 4 * BLOCK, 4 * BLOCK);
    this.next.drawPreview(ctx, PANEL_X, previewY);

    this.label("COMBO", PANEL_X, 304);
    this.value(String(this.combo), PANEL_X, 342, 30);
    this.label("MÁXIMO", PANEL_X, 380);
    this.value(String(this.maxCombo), PANEL_X, 418, 30);
  }

  private label(text: string, x: number, y: number): void {
    this.ctx.font = `600 13px ${FONT}`;
    this.ctx.fillStyle = LABEL_COLOR;
    this.ctx.fillText(text.split("").join(" "), x, y, PANEL_W);
  }

  private value(text: string, x: number, y: number, size: number): void {
    this.ctx.font = `700 ${size}px ${FONT}`;
    this.ctx.fillStyle = VALUE_COLOR;
    this.ctx.fillText(text, x, y, PANEL_W);
  }
}
