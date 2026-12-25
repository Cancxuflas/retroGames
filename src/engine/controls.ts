import type { Button, Direction, Input } from './types';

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

const BUTTON_KEYS: Record<string, Button> = {
  Space: 'action',
  KeyJ: 'action',
  KeyK: 'alt',
  KeyL: 'special',
};

export type Control = Direction | Button;
const isButton = (control: Control): control is Button =>
  control === 'action' || control === 'alt' || control === 'special';

/** Une teclado y botones táctiles en un único estado de mandos. */
export class Controls {
  private readonly held = new Map<string, Control>();
  private queue: Direction[] = [];
  private tapped: Button[] = [];

  /** Devuelve true si la tecla pertenece al juego. */
  keyDown(code: string): boolean {
    const control = BUTTON_KEYS[code] ?? DIRECTION_KEYS[code];
    if (!control) return false;
    if (!this.held.has(code)) this.press(code, control);
    return true;
  }

  /** `source` identifica el origen (tecla o dedo) para soltar solo ese. */
  press(source: string, control: Control) {
    this.held.set(source, control);
    if (isButton(control)) this.tapped.push(control);
    else if (this.queue.length < 3) this.queue.push(control);
  }

  release(source: string) {
    this.held.delete(source);
  }

  reset() {
    this.held.clear();
    this.queue = [];
    this.tapped = [];
  }

  /** Lee los mandos para un paso y consume las pulsaciones pendientes. */
  sample(): Input {
    const active = new Set(this.held.values());
    const input: Input = {
      left: active.has('left'),
      right: active.has('right'),
      up: active.has('up'),
      down: active.has('down'),
      action: active.has('action') || this.tapped.includes('action'),
      alt: active.has('alt'),
      special: active.has('special'),
      tapped: this.tapped,
      pressed: this.queue.shift() ?? null,
    };
    this.tapped = [];
    return input;
  }
}
