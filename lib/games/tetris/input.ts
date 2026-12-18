/** Acciones del jugador que el motor entiende. */
export type Action = "left" | "right" | "down" | "rotate" | "hardDrop";

const ACTION_BY_CODE: Readonly<Record<string, Action>> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowDown: "down",
  ArrowUp: "rotate",
  KeyX: "rotate",
  Space: "hardDrop",
};

/**
 * Acciones que aceptan el auto-repeat del sistema al mantener la tecla (como el
 * original, que no tiene DAS propio). Rotar y la caída instantánea se disparan
 * una sola vez por pulsación.
 */
const REPEATABLE: ReadonlySet<Action> = new Set<Action>(["left", "right", "down"]);

/** Teclas cuyo comportamiento por defecto (scroll de la página) se bloquea mientras el juego está activo. */
const BLOCKED_CODES: ReadonlySet<string> = new Set(["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

/**
 * Entrada de teclado de Tetris.
 *
 * El listener vive en `window` solo entre `attach()` y `detach()`. Mientras
 * `active` es false (pausa, modal abierto, partida detenida) no se emite ninguna
 * acción ni se hace `preventDefault`, para no romper el scroll ni los campos de
 * texto de la página (p. ej. escribir espacios en el nombre del modal).
 */
export class Input {
  private target: Window | null = null;
  private _active = false;
  private handler: ((action: Action) => void) | null = null;

  get active(): boolean {
    return this._active;
  }

  /** Función a la que se avisa de cada acción. */
  onAction(handler: (action: Action) => void): void {
    this.handler = handler;
  }

  setActive(active: boolean): void {
    this._active = active;
  }

  attach(target: Window = window): void {
    if (this.target) return; // idempotente: no duplica listeners
    this.target = target;
    target.addEventListener("keydown", this.onKeyDown);
  }

  detach(): void {
    if (!this.target) return;
    this.target.removeEventListener("keydown", this.onKeyDown);
    this.target = null;
    this._active = false;
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (!this._active) return;
    // No se secuestran atajos del navegador (p. ej. Ctrl+X).
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const action = ACTION_BY_CODE[e.code];
    if (!action) return;
    if (BLOCKED_CODES.has(e.code)) e.preventDefault();
    if (e.repeat && !REPEATABLE.has(action)) return;
    this.handler?.(action);
  };
}
