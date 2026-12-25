import type { Direction, Input } from './types';

const DIRECTION_KEYS: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
};

/** Une teclado y botones táctiles en un único estado de mandos. */
export class Controls {
  private readonly held = new Map<string, Direction | 'action'>();
  private queue: Direction[] = [];
  private actionTapped = false;

  /** Devuelve true si la tecla pertenece al juego. */
  keyDown(code: string): boolean {
    const control = code === 'Space' ? 'action' : DIRECTION_KEYS[code];
    if (!control) return false;
    if (!this.held.has(code)) this.press(code, control);
    return true;
  }

  /** `source` identifica el origen (tecla o dedo) para soltar solo ese. */
  press(source: string, control: Direction | 'action') {
    this.held.set(source, control);
    if (control === 'action') this.actionTapped = true;
    else if (this.queue.length < 3) this.queue.push(control);
  }

  release(source: string) {
    this.held.delete(source);
  }

  reset() {
    this.held.clear();
    this.queue = [];
    this.actionTapped = false;
  }

  /** Lee los mandos para un paso y consume las pulsaciones pendientes. */
  sample(): Input {
    const active = new Set(this.held.values());
    const input: Input = {
      left: active.has('left'),
      right: active.has('right'),
      up: active.has('up'),
      down: active.has('down'),
      action: active.has('action') || this.actionTapped,
      pressed: this.queue.shift() ?? null,
    };
    this.actionTapped = false;
    return input;
  }
}
