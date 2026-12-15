import { H, INITIAL_ASTEROIDS, INITIAL_LIVES, MAX_DT, RESPAWN_DELAY, SAFE_DIST, W } from "./constants";
import { Asteroid, Bullet, Particle, Ship } from "./entities";
import { Input } from "./input";
import type { AsteroidsCallbacks, AsteroidsSnapshot } from "./types";
import { dist, rand } from "./utils";

/** Estado interno de la partida. */
type GameState = "playing" | "dead" | "gameover";

/** Estado del motor (bucle y listeners). */
type Status = "idle" | "running" | "paused" | "stopped" | "destroyed";

/**
 * Motor de Asteroides. No depende de React: recibe un canvas y avisa a la
 * plataforma con callbacks. Portado de `references/started-games/02-asteroids`.
 */
export class AsteroidsGame {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly input = new Input();

  private status: Status = "idle";
  private raf = 0;
  private lastTime: number | null = null;

  private ship = new Ship();
  private bullets: Bullet[] = [];
  private asteroids: Asteroid[] = [];
  private particles: Particle[] = [];
  private score = 0;
  private lives = INITIAL_LIVES;
  private level = 1;
  private state: GameState = "playing";
  private deadTimer = 0;
  private gameOverFired = false;
  private lastEmitted: AsteroidsSnapshot | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly cb: AsteroidsCallbacks,
  ) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Asteroids: no se pudo obtener el contexto 2D del canvas");
    this.ctx = ctx;
    canvas.width = W;
    canvas.height = H;
  }

  // ── API pública ─────────────────────────────────────────────────────────────

  /** Inicia una partida nueva y arranca el bucle y los listeners. */
  start(): void {
    if (this.status === "destroyed" || this.status === "running") return;
    this.input.attach();
    this.initGame();
    this.run();
  }

  /** Nueva partida (JUGAR DE NUEVO). Funciona tras game over, FIN o pausa. */
  restart(): void {
    if (this.status === "destroyed") return;
    this.input.attach();
    this.initGame();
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
    // Con la partida terminada el bucle sigue (partículas), pero sin entrada.
    this.input.setActive(this.state !== "gameover");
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

    this.update(dt);
    this.draw();
    this.emitChange();
    this.fireGameOver();

    // Los callbacks pueden haber pausado, detenido o destruido el motor.
    if (this.status === "running") this.raf = requestAnimationFrame(this.loop);
  };

  // ── Estado ──────────────────────────────────────────────────────────────────

  private initGame(): void {
    this.ship = new Ship();
    this.bullets = [];
    this.asteroids = [];
    this.particles = [];
    this.score = 0;
    this.lives = INITIAL_LIVES;
    this.level = 1;
    this.state = "playing";
    this.deadTimer = 0;
    this.gameOverFired = false;
    this.lastEmitted = null;
    this.spawnAsteroids(INITIAL_ASTEROIDS);
    this.emitChange();
  }

  private spawnAsteroids(count: number): void {
    for (let i = 0; i < count; i++) {
      let x: number;
      let y: number;
      do {
        x = rand(0, W);
        y = rand(0, H);
      } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
      this.asteroids.push(new Asteroid(x, y, 3));
    }
  }

  private nextLevel(): void {
    this.level++;
    this.bullets = [];
    this.particles = [];
    this.ship.reset();
    this.spawnAsteroids(3 + this.level);
  }

  private explode(x: number, y: number, count = 8): void {
    for (let i = 0; i < count; i++) this.particles.push(new Particle(x, y));
  }

  private killShip(): void {
    this.explode(this.ship.x, this.ship.y, 14);
    this.ship.dead = true;
    this.lives--;
    if (this.lives <= 0) {
      this.state = "gameover";
      this.input.setActive(false);
    } else {
      this.state = "dead";
      this.deadTimer = RESPAWN_DELAY;
    }
  }

  private emitChange(): void {
    const prev = this.lastEmitted;
    if (prev && prev.score === this.score && prev.lives === this.lives && prev.level === this.level) {
      return;
    }
    this.lastEmitted = { score: this.score, lives: this.lives, level: this.level };
    this.cb.onChange(this.lastEmitted);
  }

  /** Dispara `onGameOver` una sola vez, tras notificar el último cambio. */
  private fireGameOver(): void {
    if (this.state !== "gameover" || this.gameOverFired) return;
    this.gameOverFired = true;
    this.cb.onGameOver(this.score);
  }

  // ── Update ──────────────────────────────────────────────────────────────────

  private updateParticles(dt: number): void {
    this.particles.forEach((p) => p.update(dt));
    this.particles = this.particles.filter((p) => !p.dead);
  }

  private update(dt: number): void {
    if (this.state === "gameover") {
      this.updateParticles(dt);
      return;
    }

    if (this.state === "dead") {
      this.deadTimer -= dt;
      this.updateParticles(dt);
      this.asteroids.forEach((a) => a.update(dt));
      if (this.deadTimer <= 0) {
        this.state = "playing";
        this.ship.reset();
      }
      return;
    }

    if (this.input.pressed("Space")) this.bullets.push(...this.ship.tryShoot());

    this.ship.update(dt, this.input.keys);
    this.bullets.forEach((b) => b.update(dt));
    this.asteroids.forEach((a) => a.update(dt));
    this.particles.forEach((p) => p.update(dt));

    this.bullets = this.bullets.filter((b) => !b.dead);
    this.particles = this.particles.filter((p) => !p.dead);

    // Bala vs asteroide
    const fragments: Asteroid[] = [];
    for (const b of this.bullets) {
      for (const a of this.asteroids) {
        if (!a.dead && !b.dead && dist(b, a) < a.radius) {
          b.dead = true;
          a.dead = true;
          this.score += a.points;
          this.explode(a.x, a.y, a.size * 5);
          fragments.push(...a.split());
        }
      }
    }
    this.asteroids = this.asteroids.filter((a) => !a.dead).concat(fragments);
    this.bullets = this.bullets.filter((b) => !b.dead);

    // Nave vs asteroide
    if (this.ship.invincible <= 0) {
      for (const a of this.asteroids) {
        if (dist(this.ship, a) < this.ship.radius + a.radius * 0.82) {
          this.killShip();
          break;
        }
      }
    }

    // Nivel completado
    if (this.state === "playing" && this.asteroids.length === 0) this.nextLevel();
  }

  // ── Draw ────────────────────────────────────────────────────────────────────

  private draw(): void {
    const { ctx } = this;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);

    this.particles.forEach((p) => p.draw(ctx));
    this.asteroids.forEach((a) => a.draw(ctx));
    this.bullets.forEach((b) => b.draw(ctx));
    this.ship.draw(ctx);
  }
}
