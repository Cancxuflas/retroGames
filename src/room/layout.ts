import type { GameId } from '../games/registry';

export const ROOM = { width: 7.6, height: 3.5, back: -4.6, front: 7 } as const;

/** Escala de los muebles: algo mayores que los reales para que luzcan desde la entrada. */
export const CABINET_SCALE = 1.18;

export interface CabinetSpot {
  key: string;
  /** Sin juego, la máquina aparece apagada y anuncia que llegará más adelante. */
  game: GameId | null;
  position: [number, number, number];
  rotation: number;
}

const SIDE = 2.5;
const TURN = 1.08;

export const CABINETS: readonly CabinetSpot[] = [
  { key: 'left-1', game: 'duel', position: [-SIDE, 0, 0.75], rotation: TURN },
  { key: 'left-2', game: 'muncher', position: [-SIDE, 0, -0.95], rotation: TURN },
  { key: 'left-3', game: 'serpent', position: [-SIDE, 0, -2.65], rotation: TURN },
  { key: 'right-1', game: 'breaker', position: [SIDE, 0, 0.75], rotation: -TURN },
  { key: 'right-2', game: 'swarm', position: [SIDE, 0, -0.95], rotation: -TURN },
  { key: 'right-3', game: null, position: [SIDE, 0, -2.65], rotation: -TURN },
];

export const PINBALLS = [
  { key: 'pinball-1', position: [-0.72, 0, -3.65], colors: ['#ff3d81', '#ffd23f'] },
  { key: 'pinball-2', position: [0.72, 0, -3.65], colors: ['#22e6ff', '#a04dff'] },
] as const;
