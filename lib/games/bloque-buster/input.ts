/**
 * Entrada de Bloque Buster: teclado (←/→) y ratón sobre el canvas.
 *
 * Los listeners viven solo entre `attach()` y `detach()`. Mientras `active` es
 * false (pausa, modal abierto, partida detenida) no se registra ninguna tecla
 * ni movimiento de ratón y no se hace `preventDefault`, para no romper el
 * scroll ni los campos de texto de la página (p. ej. el nombre del modal).
 * La pausa (P/Esc) la gestiona la plataforma, no este módulo.
 */
export class Input {
  private win: Window | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private _active = false;
  private leftDown = false;
  private rightDown = false;
  private moveHandler: ((x: number) => void) | null = null;

  get active(): boolean {
    return this._active;
  }

  /** −1 (←), 1 (→) o 0 (ninguna o ambas). */
  get direction(): -1 | 0 | 1 {
    return (this.rightDown ? 1 : 0) - (this.leftDown ? 1 : 0) as -1 | 0 | 1;
  }

  /** Función a la que se avisa con la X lógica (0..canvas.width) del ratón sobre el canvas. */
  onMouseMove(handler: (x: number) => void): void {
    this.moveHandler = handler;
  }

  setActive(active: boolean): void {
    this._active = active;
    if (!active) this.clearKeys();
  }

  attach(canvas: HTMLCanvasElement, win: Window = window): void {
    if (this.win) return; // idempotente: no duplica listeners
    this.win = win;
    this.canvas = canvas;
    win.addEventListener("keydown", this.onKeyDown);
    win.addEventListener("keyup", this.onKeyUp);
    win.addEventListener("blur", this.clearKeys);
    canvas.addEventListener("mousemove", this.onMouseMoveEvent);
  }

  detach(): void {
    if (!this.win || !this.canvas) return;
    this.win.removeEventListener("keydown", this.onKeyDown);
    this.win.removeEventListener("keyup", this.onKeyUp);
    this.win.removeEventListener("blur", this.clearKeys);
    this.canvas.removeEventListener("mousemove", this.onMouseMoveEvent);
    this.win = null;
    this.canvas = null;
    this._active = false;
    this.clearKeys();
  }

  private clearKeys = (): void => {
    this.leftDown = false;
    this.rightDown = false;
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (!this._active) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "ArrowLeft") this.leftDown = true;
    else if (e.key === "ArrowRight") this.rightDown = true;
    else return;
    e.preventDefault();
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    // El keyup se procesa siempre: así no queda una tecla «pegada» si se suelta en pausa.
    if (e.key === "ArrowLeft") this.leftDown = false;
    else if (e.key === "ArrowRight") this.rightDown = false;
  };

  private onMouseMoveEvent = (e: MouseEvent): void => {
    if (!this._active || !this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0) return;
    // El canvas se escala por CSS: se pasa a coordenadas lógicas.
    this.moveHandler?.((e.clientX - rect.left) * (this.canvas.width / rect.width));
  };
}
