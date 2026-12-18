import {
  BALL_SIZE,
  BASE_BALL_VX,
  BASE_BALL_VY,
  BLOCK_H,
  BLOCK_W,
  BLOCKS_ORIGIN_X,
  BLOCKS_ORIGIN_Y,
  EXPLOSION_DURATION,
  EXPLOSION_FRAMES,
  FALLBACK_COLORS,
  H,
  PADDLE_H,
  PADDLE_SPEED,
  PADDLE_TOLERANCE,
  PADDLE_W,
  PADDLE_Y,
  SPRITES,
  W,
  type BlockColor,
  type SpriteRect,
} from "./constants";
import type { LevelBlock } from "./levels";
import { clamp, collideAABB, type Rect } from "./utils";

/** Spritesheet ya cargado, o `null` para dibujar rectángulos de color (respaldo). */
export type Sheet = CanvasImageSource | null;

function drawSprite(ctx: CanvasRenderingContext2D, sheet: Sheet, sp: SpriteRect, r: Rect, fallback: string): void {
  if (sheet) {
    ctx.drawImage(sheet, sp.sx, sp.sy, sp.sw, sp.sh, r.x, r.y, r.w, r.h);
  } else {
    ctx.fillStyle = fallback;
    ctx.fillRect(r.x, r.y, r.w, r.h);
  }
}

export class Paddle implements Rect {
  x = (W - PADDLE_W) / 2;
  readonly y = PADDLE_Y;
  readonly w = PADDLE_W;
  readonly h = PADDLE_H;

  /** Centra la paleta (inicio de partida). */
  reset(): void {
    this.x = (W - this.w) / 2;
  }

  /** Mueve con las flechas: `dir` −1 (izquierda) o 1 (derecha). */
  move(dir: -1 | 1, dt: number): void {
    this.x = clamp(this.x + dir * PADDLE_SPEED * dt, 0, W - this.w);
  }

  /** Centra la paleta en `cx` (ratón), sin salirse del campo. */
  centerAt(cx: number): void {
    this.x = clamp(cx - this.w / 2, 0, W - this.w);
  }

  draw(ctx: CanvasRenderingContext2D, sheet: Sheet): void {
    drawSprite(ctx, sheet, SPRITES.paddle, this, "#e0e0e0");
  }
}

export class Ball implements Rect {
  x = 0;
  y = 0;
  readonly w = BALL_SIZE;
  readonly h = BALL_SIZE;
  vx = BASE_BALL_VX;
  vy = BASE_BALL_VY;

  /** Coloca la pelota sobre la paleta con la velocidad `(200·k, −300·k)`. */
  placeOn(paddle: Paddle, speed: number): void {
    this.x = paddle.x + (paddle.w - this.w) / 2;
    this.y = paddle.y - this.h;
    this.vx = BASE_BALL_VX * speed;
    this.vy = BASE_BALL_VY * speed;
  }

  /** Avanza y rebota en paredes izquierda, derecha y techo. */
  update(dt: number): void {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.x <= 0) {
      this.x = 0;
      this.vx = Math.abs(this.vx);
    }
    if (this.x + this.w >= W) {
      this.x = W - this.w;
      this.vx = -Math.abs(this.vx);
    }
    if (this.y <= 0) {
      this.y = 0;
      this.vy = Math.abs(this.vy);
    }
  }

  /** Rebota en la paleta solo si desciende (tolerancia de 8 px), sin cambiar el ángulo. */
  bounceOffPaddle(paddle: Paddle): boolean {
    if (
      this.vy > 0 &&
      this.x + this.w > paddle.x &&
      this.x < paddle.x + paddle.w &&
      this.y + this.h >= paddle.y &&
      this.y + this.h <= paddle.y + paddle.h + PADDLE_TOLERANCE
    ) {
      this.y = paddle.y - this.h;
      this.vy = -Math.abs(this.vy);
      return true;
    }
    return false;
  }

  /** `true` si ha caído por debajo del campo. */
  get lost(): boolean {
    return this.y > H;
  }

  draw(ctx: CanvasRenderingContext2D, sheet: Sheet): void {
    drawSprite(ctx, sheet, SPRITES.ball, this, "#ffffff");
  }
}

export class Block implements Rect {
  readonly x: number;
  readonly y: number;
  readonly w = BLOCK_W;
  readonly h = BLOCK_H;
  readonly color: BlockColor;
  alive = true;

  constructor(b: LevelBlock) {
    this.x = BLOCKS_ORIGIN_X + b.col * BLOCK_W;
    this.y = BLOCKS_ORIGIN_Y + b.row * BLOCK_H;
    this.color = b.color;
  }

  hits(ball: Rect): boolean {
    return this.alive && collideAABB(ball, this);
  }

  draw(ctx: CanvasRenderingContext2D, sheet: Sheet): void {
    if (this.alive) drawSprite(ctx, sheet, SPRITES.blocks[this.color], this, FALLBACK_COLORS[this.color]);
  }
}

/** Explosión de 4 frames durante `EXPLOSION_DURATION` ms en la posición de un bloque roto. */
export class Explosion implements Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly color: BlockColor;
  /** ms transcurridos. */
  elapsed = 0;

  constructor(block: Block) {
    this.x = block.x;
    this.y = block.y;
    this.w = block.w;
    this.h = block.h;
    this.color = block.color;
  }

  update(dt: number): void {
    this.elapsed += dt * 1000;
  }

  get done(): boolean {
    return this.elapsed >= EXPLOSION_DURATION;
  }

  draw(ctx: CanvasRenderingContext2D, sheet: Sheet): void {
    const frames = EXPLOSION_FRAMES[this.color];
    const i = Math.min(Math.floor((this.elapsed / EXPLOSION_DURATION) * frames.length), frames.length - 1);
    // Sin spritesheet el bloque simplemente desaparece (el fallback no anima).
    if (sheet) ctx.drawImage(sheet, frames[i].sx, frames[i].sy, frames[i].sw, frames[i].sh, this.x, this.y, this.w, this.h);
  }
}
