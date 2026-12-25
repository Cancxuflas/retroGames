/** Resolución lógica común a todos los juegos (vertical, 3:4). */
export const WIDTH = 480;
export const HEIGHT = 640;

/** Paso fijo de simulación: la lógica no depende de los FPS del monitor. */
export const STEP = 1 / 60;

export type Direction = 'up' | 'down' | 'left' | 'right';

/** Estado de los mandos en un paso de simulación. */
export interface Input {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  action: boolean;
  /** Última dirección pulsada desde el paso anterior, si la hay. */
  pressed: Direction | null;
}

export const IDLE_INPUT: Readonly<Input> = {
  left: false,
  right: false,
  up: false,
  down: false,
  action: false,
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
  | 'lose';

export interface GameContext {
  /** Generador de números en [0, 1). Se inyecta para poder probar los juegos. */
  random: () => number;
  play: (sound: SoundName) => void;
}

/** Contrato que cumple cada juego. La lógica no conoce ni React ni el DOM. */
export interface Game {
  readonly score: number;
  readonly isOver: boolean;
  update(dt: number, input: Input): void;
  draw(ctx: CanvasRenderingContext2D): void;
  /** Jugador automático que anima la pantalla de la máquina en la sala. */
  autopilot(): Input;
}
