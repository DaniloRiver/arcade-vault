import {
  BLOCK_SCORE,
  H,
  LIVES,
  MAX_DT,
  START_LEVEL_MAX,
  START_LEVEL_MIN,
  W,
} from "./constants";
import { Ball, Block, Explosion, Paddle, type Sheet } from "./entities";
import { Input } from "./input";
import { LEVELS } from "./levels";
import type { BloqueBusterCallbacks, BloqueBusterOptions, BloqueBusterSnapshot } from "./types";
import { clamp } from "./utils";

/** Estado interno de la partida. */
type GameState = "playing" | "gameover";

/** Estado del motor (bucle y listeners). */
type Status = "idle" | "running" | "paused" | "stopped" | "destroyed";

const SPRITESHEET_URL = "/games/bloque-buster/spritesheet-breakout.png";

/**
 * Motor de Bloque Buster (Arkanoid). No depende de React: recibe un canvas y
 * avisa a la plataforma con callbacks. Portado de `references/started-games/04-arkanoid`.
 */
export class BloqueBusterGame {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly input = new Input();
  private readonly paddle = new Paddle();
  private readonly ball = new Ball();

  private status: Status = "idle";
  private raf = 0;
  private lastTime: number | null = null;

  private blocks: Block[] = [];
  private explosions: Explosion[] = [];
  private score = 0;
  private lives = LIVES;
  private level = START_LEVEL_MIN;
  private state: GameState = "playing";
  private gameOverFired = false;
  private lastEmitted: BloqueBusterSnapshot | null = null;

  /** Spritesheet cargado, o `null` (cargando o fallido → rectángulos de color). */
  private sheet: Sheet = null;
  /** `true` cuando la carga terminó (con éxito o con error): hasta entonces la partida espera. */
  private sheetSettled = false;
  private image: HTMLImageElement | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly cb: BloqueBusterCallbacks,
  ) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Bloque Buster: no se pudo obtener el contexto 2D del canvas");
    this.ctx = ctx;
    canvas.width = W;
    canvas.height = H;
    this.input.onMouseMove((x) => this.paddle.centerAt(x));
    this.loadSheet();
  }

  // ── API pública ─────────────────────────────────────────────────────────────

  /** Inicia una partida nueva y arranca el bucle y los listeners. */
  start(opts: BloqueBusterOptions): void {
    if (this.status === "destroyed" || this.status === "running") return;
    this.input.attach(this.canvas);
    this.initGame(opts);
    this.run();
  }

  /** Nueva partida (JUGAR DE NUEVO). Funciona tras game over, FIN o pausa. */
  restart(opts: BloqueBusterOptions): void {
    if (this.status === "destroyed") return;
    this.input.attach(this.canvas);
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

  /** Detiene el bucle sin disparar `onGameOver` (botón FIN o modal abierto). */
  stop(): void {
    if (this.status === "destroyed" || this.status === "stopped") return;
    this.status = "stopped";
    this.halt();
    this.input.setActive(false);
  }

  /** Cancela el bucle, quita los listeners y descarta la carga pendiente. Idempotente. */
  destroy(): void {
    if (this.status === "destroyed") return;
    this.status = "destroyed";
    this.halt();
    this.input.detach();
    if (this.image) {
      this.image.onload = null;
      this.image.onerror = null;
      this.image = null;
    }
  }

  // ── Spritesheet ─────────────────────────────────────────────────────────────

  private loadSheet(): void {
    const img = new Image();
    this.image = img;
    img.onload = () => {
      if (this.status === "destroyed") return;
      this.sheet = img;
      this.sheetSettled = true;
      this.image = null;
    };
    img.onerror = () => {
      if (this.status === "destroyed") return;
      console.error("Bloque Buster: no se pudo cargar el spritesheet; se usan rectángulos de color");
      this.sheet = null;
      this.sheetSettled = true;
      this.image = null;
    };
    img.src = SPRITESHEET_URL;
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

    const dt = this.lastTime === null ? 0 : Math.min((ts - this.lastTime) / 1000, MAX_DT);
    this.lastTime = ts;

    // La partida espera a que el spritesheet termine de cargar (o falle).
    if (this.sheetSettled) this.update(dt);

    this.draw();
    this.emitChange();
    this.fireGameOver();

    // Los callbacks pueden haber pausado, detenido o destruido el motor.
    if (this.status === "running") this.raf = requestAnimationFrame(this.loop);
  };

  // ── Estado ──────────────────────────────────────────────────────────────────

  private initGame(opts: BloqueBusterOptions): void {
    const startLevel = clamp(Math.trunc(opts.startLevel) || START_LEVEL_MIN, START_LEVEL_MIN, START_LEVEL_MAX);
    this.score = 0;
    this.lives = LIVES;
    this.state = "playing";
    this.gameOverFired = false;
    this.lastEmitted = null;
    this.paddle.reset();
    this.loadLevel(startLevel);
    this.emitChange();
  }

  /** Carga un nivel: bloques nuevos, sin explosiones y pelota sobre la paleta (que no se recoloca). */
  private loadLevel(n: number): void {
    this.level = n;
    const level = LEVELS[n - 1];
    this.blocks = level.blocks.map((b) => new Block(b));
    this.explosions = [];
    this.ball.placeOn(this.paddle, level.speed);
  }

  private update(dt: number): void {
    if (this.state !== "playing") return;
    const { paddle, ball } = this;

    // Paleta (teclado; el ratón la mueve desde su propio listener).
    const dir = this.input.direction;
    if (dir !== 0) paddle.move(dir, dt);

    // Pelota: movimiento, paredes y paleta.
    ball.update(dt);
    ball.bounceOffPaddle(paddle);

    // Bloques: como máximo uno por frame; invierte solo vy.
    for (const block of this.blocks) {
      if (!block.hits(ball)) continue;
      block.alive = false;
      this.explosions.push(new Explosion(block));
      this.score += BLOCK_SCORE;
      ball.vy = -ball.vy;
      if (this.blocks.every((b) => !b.alive)) {
        if (this.level < START_LEVEL_MAX) this.loadLevel(this.level + 1);
        else this.finish(); // victoria: fin de partida normal
      }
      break;
    }
    if (this.state !== "playing") return; // el fin corta el frame (evita doble fin)

    // Explosiones.
    for (const e of this.explosions) e.update(dt);
    this.explosions = this.explosions.filter((e) => !e.done);

    // Pelota perdida.
    if (ball.lost) {
      this.lives--;
      if (this.lives <= 0) {
        this.lives = 0;
        this.finish();
      } else {
        ball.placeOn(paddle, LEVELS[this.level - 1].speed);
      }
    }
  }

  private finish(): void {
    this.state = "gameover";
    this.input.setActive(false);
  }

  private emitChange(): void {
    const prev = this.lastEmitted;
    if (prev && prev.score === this.score && prev.lives === this.lives && prev.level === this.level) return;
    this.lastEmitted = { score: this.score, lives: this.lives, level: this.level };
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

  // ── Dibujo ──────────────────────────────────────────────────────────────────

  /** Solo el campo de juego: puntuación, vidas y nivel los muestra el HUD de la plataforma. */
  private draw(): void {
    const { ctx, sheet } = this;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    // Mientras el spritesheet carga solo se ve el fondo (evita un parpadeo de rectángulos).
    if (!this.sheetSettled) return;

    for (const b of this.blocks) b.draw(ctx, sheet);
    for (const e of this.explosions) e.draw(ctx, sheet);
    this.paddle.draw(ctx, sheet);
    this.ball.draw(ctx, sheet);
  }
}
