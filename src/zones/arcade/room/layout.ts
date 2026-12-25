import type { GameId } from '../../../games/registry';

export const ROOM = { width: 7.6, height: 3.5, back: -4.6, front: 7 } as const;

/** Escala de los muebles: algo mayores que los reales para que luzcan desde la entrada. */
export const CABINET_SCALE = 1.18;

export interface CabinetSpot {
  key: string;
  game: GameId;
  position: [number, number, number];
  rotation: number;
}

const SIDE = 2.5;
const TURN = 1.08;

export const CABINETS: readonly CabinetSpot[] = [
  { key: 'left-1', game: 'duel', position: [-SIDE, 0, 0.75], rotation: TURN },
  { key: 'left-2', game: 'muncher', position: [-SIDE, 0, -0.95], rotation: TURN },
  { key: 'left-3', game: 'serpent', position: [-SIDE, 0, -2.65], rotation: TURN },
  { key: 'right-1', game: 'racer', position: [SIDE, 0, 0.75], rotation: -TURN },
  { key: 'right-2', game: 'breaker', position: [SIDE, 0, -0.95], rotation: -TURN },
  { key: 'right-3', game: 'swarm', position: [SIDE, 0, -2.65], rotation: -TURN },
];

export interface PinballSpot {
  key: string;
  position: [number, number, number];
  colors: readonly [string, string];
  /** Sin juego, la máquina está apagada. */
  game?: GameId;
}

/** Colocación del tablero dentro del mueble: 6,5° de caída y pulgadas a escala. */
export const TABLE_POSE = { scale: 0.0325, height: 0.95, depth: 0.12, tilt: (6.5 * Math.PI) / 180 } as const;

export const PINBALLS: readonly PinballSpot[] = [
  { key: 'pinball-1', position: [-0.72, 0, -3.65], colors: ['#ff3d81', '#ffd23f'], game: 'pinball' },
  { key: 'pinball-2', position: [0.72, 0, -3.65], colors: ['#22e6ff', '#a04dff'] },
];

/** Clave de la máquina que contiene cada juego. */
export const machineOf = (game: GameId): string | null =>
  [...CABINETS, ...PINBALLS].find((spot) => spot.game === game)?.key ?? null;
