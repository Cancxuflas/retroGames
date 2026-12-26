import { type Corner, type Point, roundCorners, roundedRect } from '../../core/outline';

/*
 * Plano del centro comercial, en metros: x hacia la derecha y z hacia quien mira.
 * El recinto ocupa el fondo y la derecha; mi casa, un islote unido por un puente.
 */

/** Altura de la terraza donde están la biblioteca y el cine. */
export const TERRACE_HEIGHT = 1.5;
export const WATER_LEVEL = -0.55;

/** Bandeja de la maqueta: lo que no es tierra es agua. */
export const BASE = roundCorners([[-16, -11.5], [16, -11.5], [16, 10], [-16, 10]], 4, 14);

export const LAND = roundCorners(
  [
    [-16.05, -11.55, 4], [16.05, -11.55, 4], [16.05, 6.2, 1.2], [12.6, 7.4], [5.6, 5.9], [-0.8, 6.9],
    [-3.7, 5.6], [-4.6, 1.5], [-9.4, -0.5], [-16.05, 0.1, 1.2],
  ],
  1.8,
);

export const TERRACE = roundCorners(
  [
    [-13.8, -10.9], [14.9, -10.9, 3.2], [15, -3], [11.6, -1.9], [6.8, -3.6], [4.8, -7], [-2.2, -7.2],
    [-3.8, -3.3], [-8.4, -2.3], [-14.4, -3.6],
  ],
  1.4,
);

export const ISLE = roundCorners(
  [[-14.6, 2.6], [-9.6, 1.7], [-7.1, 3.8], [-7.3, 7.4], [-10.4, 9.2], [-14.6, 7.9]],
  2,
);

/** Estanque de la plaza. */
export const POND = roundCorners([[-3, 2.6], [-1.4, 1.7], [0.3, 2.7], [-0.1, 4.3], [-2.2, 4.6]], 1, 10);

const garden = (...corners: Corner[]) => roundCorners(corners, 0.45, 5);

export const GARDENS: readonly { y: number; outline: Point[] }[] = [
  { y: 0, outline: garden([-15, -2.9], [-10, -1.9], [-9.6, -1.2], [-15.2, -0.8]) },
  { y: 0, outline: garden([-4.3, 0.2], [-3.2, -1.2], [-2.9, 0.4], [-3.8, 1.2]) },
  { y: 0, outline: garden([3.4, 3.1], [5.6, 2.6], [5.4, 4], [3.9, 4.5]) },
  { y: 0, outline: garden([13, -1.3], [15.3, -2.2], [15.3, 3], [13.4, 1.8]) },
  { y: 0, outline: garden([12.6, 4.7], [15.2, 4], [15.2, 5.5], [12.9, 6.3]) },
  { y: TERRACE_HEIGHT, outline: garden([-2.6, -10.4], [6.2, -10.4], [5, -7.8], [-1.6, -8]) },
  { y: TERRACE_HEIGHT, outline: garden([-13.3, -9.8], [-11.9, -10.2], [-12.2, -5.4], [-13.7, -4.6]) },
];

/** Tramos de escalera: `at` es el borde de la terraza y `turn`, hacia dónde bajan. */
export const STAIRS = [
  { at: [-6.1, -2.78], turn: 0.21 },
  { at: [9.2, -2.72], turn: -0.34 },
] as const;
export const STEPS = 6;
export const STEP_DEPTH = 0.36;

export const BRIDGE = { from: [-7.5, 5.7], to: [-3.4, 4.9], rise: 0.55 } as const;

type Step = readonly [x: number, y: number, z: number];
/**
 * El paseo: un mismo camino de color que sale de casa, cruza el puente y llega a todas las
 * puertas. Por él anda la gente.
 */
const H = TERRACE_HEIGHT;
export const WALKS: readonly (readonly Step[])[] = [
  [[-10.6, 0, 7.8], [-9.6, 0, 7.4], [-8.5, 0, 6.4], [-7.5, 0, 5.7]],
  [[-3.4, 0, 4.9], [-2, 0, 5.4], [0.2, 0, 5.2], [1.4, 0, 3.4], [1.35, 0, 0.9]],
  [[1.3, 0, 2.2], [4, 0, 1.5], [6.4, 0, 1.6], [7.4, 0, 2.6]],
  [[4, 0, 1.5], [6.4, 0, 0.9], [8.45, 0, -0.65]],
  [[1.4, 0, 2.4], [-0.6, 0, 1.3], [-2.4, 0, 1.4], [-4.2, 0, 0.6], [-5.7, 0, -0.75]],
  [[-6.1, H, -2.8], [-6.7, H, -3.3], [-7.3, H, -4]],
  [[9.2, H, -2.75], [9.6, H, -3.7]],
];

/** Recorridos completos, de puerta a puerta, con sus escaleras y su puente. */
export const STROLLS: readonly (readonly Step[])[] = [
  [
    ...WALKS[0]!, [-6.4, 0.42, 5.49], [-5.45, 0.6, 5.3], [-4.5, 0.42, 5.11], ...WALKS[1]!.slice(0, 4),
    [2.4, 0, 2], ...WALKS[2]!.slice(1),
  ],
  [...WALKS[5]!.toReversed(), [-5.7, 0, -0.75], ...WALKS[4]!.toReversed().slice(1), [2.6, 0, 1.9], ...WALKS[3]!, ...WALKS[6]!],
  [[5.8, 0, 4.9], [3, 0, 5.4], [0.6, 0, 6.1], [-2.2, 0, 5.8], [-3.9, 0, 3.4], [-3.6, 0, 1.6], [-1.2, 0, 1.2], [2, 0, 1.8], [6, 0, 1.9]],
];

/** Huella de un edificio sobre el suelo. */
export const footprint = (width: number, depth: number) =>
  roundedRect(width, depth, Math.min(width, depth) * 0.36, 8);
