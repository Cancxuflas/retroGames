import type { PlushId } from '../plushes/kinds';

/** Resolución lógica de los juegos verticales (3:4). */
export const WIDTH = 480;
export const HEIGHT = 640;

export interface ScreenSize {
  width: number;
  height: number;
}
export const PORTRAIT: ScreenSize = { width: WIDTH, height: HEIGHT };
/** Resolución lógica de los juegos apaisados (4:3). */
export const LANDSCAPE: ScreenSize = { width: 640, height: 480 };

/** Paso fijo de simulación: la lógica no depende de los FPS del monitor. */
export const STEP = 1 / 60;

/** Botones de la máquina; cada juego usa los que necesita. */
export type Button = 'action' | 'alt' | 'special';
export type Direction = 'up' | 'down' | 'left' | 'right';

/** Estado de los mandos en un paso de simulación. */
export interface Input {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  /** Botones mantenidos. */
  action: boolean;
  alt: boolean;
  special: boolean;
  /** Botones pulsados desde el paso anterior. */
  tapped: readonly Button[];
  /** Última dirección pulsada desde el paso anterior, si la hay. */
  pressed: Direction | null;
}

export const IDLE_INPUT: Readonly<Input> = {
  left: false,
  right: false,
  up: false,
  down: false,
  action: false,
  alt: false,
  special: false,
  tapped: [],
  pressed: null,
};

export type SoundName =
  | 'eat'
  | 'power'
  | 'shoot'
  | 'hit'
  | 'bounce'
  | 'explode'
  | 'levelUp'
  | 'lose'
  | 'punch'
  | 'block'
  | 'swing'
  | 'special'
  | 'bell'
  | 'skid'
  | 'turbo'
  | 'pass'
  | 'flipper'
  | 'bumper'
  | 'sling'
  | 'drop'
  | 'spinner'
  | 'ramp'
  | 'rollover'
  | 'plunger'
  | 'knocker'
  | 'drain'
  | 'switch'
  | 'motor';

export interface GameContext {
  /** Generador de números en [0, 1). Se inyecta para poder probar los juegos. */
  random: () => number;
  play: (sound: SoundName) => void;
  /** Se ha ganado un peluche. Solo lo escucha la partida de verdad, no la demostración. */
  prize?: (plush: PlushId) => void;
}

/** Contrato que cumple cada juego. La lógica no conoce ni React ni el DOM. */
export interface Game {
  readonly score: number;
  readonly isOver: boolean;
  /** Título del resultado cuando la partida acaba bien. */
  readonly ending?: string | null;
  /** Qué pasa después, bajo el resultado. */
  readonly epilogue?: string | null;
  /** Se ha ganado, en los juegos que se pueden ganar. */
  readonly won?: boolean;
  update(dt: number, input: Input): void;
  draw(ctx: CanvasRenderingContext2D): void;
  /** Jugador automático que anima la pantalla de la máquina en la sala. */
  autopilot(): Input;
}
