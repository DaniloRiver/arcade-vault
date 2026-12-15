import type { Keys } from "./entities";

/** Teclas del juego cuyo comportamiento por defecto (scroll, clic) se bloquea mientras está activo. */
const GAME_KEYS = ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

/**
 * Entrada de teclado del juego.
 *
 * Los listeners viven en `window` solo entre `attach()` y `detach()`. Además,
 * mientras `active` es false (pausa, modal abierto, partida detenida) no se
 * registra ninguna tecla ni se hace `preventDefault`, para no romper el scroll
 * ni los campos de texto de la página.
 */
export class Input {
  private down: Record<string, boolean | undefined> = {};
  private justPressed: Record<string, boolean | undefined> = {};
  private target: Window | null = null;
  private _active = false;

  /** Estado actual de las teclas, por `KeyboardEvent.code`. */
  get keys(): Keys {
    return this.down;
  }

  get active(): boolean {
    return this._active;
  }

  /** Activa o desactiva la captura. Al desactivar se sueltan todas las teclas. */
  setActive(active: boolean): void {
    if (this._active === active) return;
    this._active = active;
    if (!active) this.clear();
  }

  attach(target: Window = window): void {
    if (this.target) return; // idempotente: no duplica listeners
    this.target = target;
    target.addEventListener("keydown", this.onKeyDown);
    target.addEventListener("keyup", this.onKeyUp);
    target.addEventListener("blur", this.clear);
  }

  detach(): void {
    if (!this.target) return;
    this.target.removeEventListener("keydown", this.onKeyDown);
    this.target.removeEventListener("keyup", this.onKeyUp);
    this.target.removeEventListener("blur", this.clear);
    this.target = null;
    this._active = false;
    this.clear();
  }

  /** True una sola vez por pulsación (ignora el auto-repeat). */
  pressed(code: string): boolean {
    const val = !!this.justPressed[code];
    this.justPressed[code] = false;
    return val;
  }

  /** Suelta todas las teclas y descarta pulsaciones pendientes. */
  readonly clear = (): void => {
    for (const code of Object.keys(this.down)) this.down[code] = false;
    this.justPressed = {};
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (!this._active) return;
    this.justPressed[e.code] = !this.down[e.code];
    this.down[e.code] = true;
    if (GAME_KEYS.includes(e.code)) e.preventDefault();
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.down[e.code] = false;
  };
}
