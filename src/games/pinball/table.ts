/**
 * Plano de la mesa. Las medidas van en pulgadas, como en las máquinas reales:
 * `x` crece hacia la derecha, `y` hacia el fondo y `z` es la altura sobre el tablero.
 */
export const TABLE = { width: 20.14, length: 42 } as const;
export const BALL_RADIUS = 0.53;
/** Eje de simetría del campo, sin contar el carril de lanzamiento. */
export const CENTER_X = 9.25;
const mirror = (x: number) => CENTER_X * 2 - x;

export type Point = readonly [x: number, y: number];
export type Point3 = readonly [x: number, y: number, z: number];

export type Material = 'steel' | 'rubber' | 'rail' | 'apron';
export interface Wall {
  points: readonly Point[];
  radius: number;
  material: Material;
  closed?: boolean;
}

const ARC = { x: 10.07, y: 31.5, r: 9.89 } as const;
const arc = (from: number, to: number, steps: number): Point[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [ARC.x + Math.cos(a) * ARC.r, ARC.y + Math.sin(a) * ARC.r];
  });
const flip = (points: readonly Point[]): Point[] => points.map(([x, y]) => [mirror(x), y]);

const laneGuide: Point[] = [[1.95, 13.1], [1.95, 9.4], [5.15, 7.2]];
const orbitGuide: Point[] = [[2.25, 21.2], [2.25, 31], [2.5, 33]];
const rampRoof: Point[] = [[6.1, 22.6], [6.1, 27], [4.9, 28.2], [2.25, 29.3]];
const rampSide: Point[] = [[3.7, 22.6], [3.7, 27.4]];
const apron: Point[] = [[0.18, 5.6], [7.2, 2.6], [7.2, 0]];

/** Piezas que tapan los laterales del desagüe. */
export const APRONS: readonly (readonly Point[])[] = [
  [...apron, [0.18, 0]],
  [...flip(apron), [mirror(0.18), 0]],
];

export const WALLS: readonly Wall[] = [
  {
    material: 'rail',
    radius: 0.12,
    points: [[0.18, 3], [0.18, 14.8], [0.95, 17.4], [0.18, 20.2], ...arc(180, 0, 48), [19.96, 0]],
  },
  { material: 'rail', radius: 0.12, points: [[18.32, 3], [18.32, 14.8], [17.55, 17.4], [18.32, 20.2], [18.32, 31.3]] },
  { material: 'rail', radius: 0.1, points: [[18.46, 0], [18.46, 31.3]] },
  { material: 'steel', radius: 0.12, points: laneGuide },
  { material: 'steel', radius: 0.12, points: flip(laneGuide) },
  { material: 'steel', radius: 0.12, points: orbitGuide },
  { material: 'steel', radius: 0.12, points: flip(orbitGuide) },
  { material: 'steel', radius: 0.12, points: rampRoof },
  { material: 'steel', radius: 0.12, points: flip(rampRoof) },
  { material: 'steel', radius: 0.12, points: rampSide },
  { material: 'steel', radius: 0.12, points: flip(rampSide) },
  // Soporte de las dianas abatibles
  { material: 'rubber', radius: 0.14, points: [[7.75, 26.45], [9.25, 27.4], [10.75, 26.45]] },
  { material: 'rubber', radius: 0.14, points: [[7.75, 26.45], [10.75, 26.45]] },
  // Separadores de los carriles superiores
  ...[5.85, 7.55, 9.25, 10.95, 12.65].map(
    (x): Wall => ({ material: 'steel', radius: 0.15, points: [[x, 36], [x, 37.6]] }),
  ),
  { material: 'apron', radius: 0.1, points: apron },
  { material: 'apron', radius: 0.1, points: flip(apron) },
];

/** Postes sueltos con goma. */
export const POSTS: readonly { at: Point; radius: number }[] = [
  { at: [1.95, 13.2], radius: 0.24 },
  { at: [mirror(1.95), 13.2], radius: 0.24 },
  { at: [2.25, 21.1], radius: 0.22 },
  { at: [mirror(2.25), 21.1], radius: 0.22 },
  { at: [3.7, 22.5], radius: 0.2 },
  { at: [mirror(3.7), 22.5], radius: 0.2 },
  { at: [6.1, 22.5], radius: 0.2 },
  { at: [mirror(6.1), 22.5], radius: 0.2 },
];

export const BUMPERS: readonly { at: Point; radius: number; color: string }[] = [
  { at: [6.7, 33], radius: 1.15, color: '#ff3d81' },
  { at: [11.8, 33], radius: 1.15, color: '#22e6ff' },
  { at: [9.25, 30.2], radius: 1.15, color: '#ffb02e' },
];

/** Triángulos de goma sobre las palas. La cara que golpea va del primer al tercer vértice. */
const sling: readonly [Point, Point, Point] = [[3.75, 13], [3.75, 10.3], [6.3, 8.75]];
export const SLINGS: readonly (readonly [Point, Point, Point])[] = [
  sling,
  [[mirror(3.75), 13], [mirror(3.75), 10.3], [mirror(6.3), 8.75]],
];

export const FLIPPER = {
  length: 3,
  base: 0.48,
  tip: 0.27,
  rest: -30,
  up: 30,
} as const;
export const FLIPPER_PIVOTS: readonly [Point, Point] = [[5.55, 6.6], [mirror(5.55), 6.6]];

/** Dianas: segmentos que miran al jugador. */
export const DROPS: readonly (readonly [Point, Point])[] = [0, 1, 2].map((i) => [
  [7.82 + i, 26],
  [8.68 + i, 26],
]);
export const STANDUPS: readonly (readonly [Point, Point])[] = [
  [[2.5, 22.3], [3.5, 22.3]],
  [[mirror(3.5), 22.3], [mirror(2.5), 22.3]],
];

/** Puertas de un solo sentido: dejan subir la bola, pero no bajar. */
export const GATES: readonly (readonly [Point, Point])[] = [
  [[18.4, 31.4], [19.96, 32.3]],
  [[2.6, 33.2], [0.18, 34.4]],
];

export const SAUCER = { x: 11.575, y: 25.3, radius: 0.62 } as const;
export const PLUNGER = { x: 19.21, y: 4.6, travel: 2.4 } as const;
export const SPINNER = { x: 1.21, y: 25.2, width: 1.6 } as const;
export const DRAIN_Y = 1.4;

export type SensorId =
  | `nova${0 | 1 | 2 | 3}`
  | 'inlane0'
  | 'inlane1'
  | 'outlane0'
  | 'outlane1'
  | 'orbitLow0'
  | 'orbitLow1'
  | 'orbitTop0'
  | 'orbitTop1'
  | 'spinner';

/** Pasillos que detectan el paso de la bola por debajo de ella. */
export const SENSORS: readonly { id: SensorId; at: Point; half: number }[] = [
  ...([0, 1, 2, 3] as const).map((i) => ({ id: `nova${i}` as const, at: [6.7 + i * 1.7, 36.7] as const, half: 0.7 })),
  { id: 'inlane0', at: [2.85, 11.4], half: 0.7 },
  { id: 'inlane1', at: [mirror(2.85), 11.4], half: 0.7 },
  { id: 'outlane0', at: [1.05, 10.6], half: 0.7 },
  { id: 'outlane1', at: [mirror(1.05), 10.6], half: 0.7 },
  { id: 'orbitLow0', at: [1.21, 22.4], half: 0.9 },
  { id: 'orbitLow1', at: [mirror(1.21), 22.4], half: 0.9 },
  { id: 'spinner', at: [SPINNER.x, SPINNER.y], half: 0.9 },
  { id: 'orbitTop0', at: [1.21, 30.6], half: 0.9 },
  { id: 'orbitTop1', at: [mirror(1.21), 30.6], half: 0.9 },
];

const rampPath: Point3[] = [
  [4.9, 23.6, 0],
  [4.9, 25.5, 0.9],
  [4.85, 28, 2.3],
  [4.5, 31, 3],
  [3.6, 33.6, 3.15],
  [2.3, 34.1, 3.1],
  [1.35, 32.6, 2.95],
  [1.15, 28, 2.7],
  [1.15, 22, 2.35],
  [1.35, 17.6, 2.05],
  [2.45, 15, 1.7],
  [2.85, 13.3, 1.25],
];

/** Recorrido de una rampa muestreado a intervalos iguales. */
export interface Rail {
  points: readonly Point3[];
  length: number;
}
const RAIL_STEP = 0.1;

function sampleRail(control: readonly Point3[]): Rail {
  const dense: Point3[] = [];
  for (let i = 0; i < control.length - 1; i++) {
    const p0 = control[Math.max(0, i - 1)]!;
    const p1 = control[i]!;
    const p2 = control[i + 1]!;
    const p3 = control[Math.min(control.length - 1, i + 2)]!;
    for (let k = 0; k < 40; k++) {
      const t = k / 40;
      const at = (axis: 0 | 1 | 2) =>
        0.5 *
        (2 * p1[axis] +
          (p2[axis] - p0[axis]) * t +
          (2 * p0[axis] - 5 * p1[axis] + 4 * p2[axis] - p3[axis]) * t * t +
          (3 * p1[axis] - p0[axis] - 3 * p2[axis] + p3[axis]) * t * t * t);
      dense.push([at(0), at(1), at(2)]);
    }
  }
  dense.push(control.at(-1)!);

  const points: Point3[] = [dense[0]!];
  let carried = 0;
  for (let i = 1; i < dense.length; i++) {
    const a = dense[i - 1]!;
    const b = dense[i]!;
    const gap = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    let at = RAIL_STEP - carried;
    while (at <= gap) {
      const t = at / gap;
      points.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
      at += RAIL_STEP;
    }
    carried = gap - (at - RAIL_STEP);
  }
  return { points, length: (points.length - 1) * RAIL_STEP };
}

export const RAILS: readonly [Rail, Rail] = [
  sampleRail(rampPath),
  sampleRail(rampPath.map(([x, y, z]) => [mirror(x), y, z])),
];

export function railAt(rail: Rail, s: number): Point3 {
  const at = Math.max(0, Math.min(rail.points.length - 1.001, s / RAIL_STEP));
  const i = Math.floor(at);
  const t = at - i;
  const a = rail.points[i]!;
  const b = rail.points[i + 1]!;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** Boca de cada rampa: la bola la toma si cruza `y` subiendo. */
export const RAMP_MOUTHS: readonly { x: number; y: number; half: number }[] = [
  { x: 4.9, y: 23.6, half: 1.1 },
  { x: mirror(4.9), y: 23.6, half: 1.1 },
];

export type LampId =
  | `nova${0 | 1 | 2 | 3}`
  | `bonus${2 | 3 | 4 | 5 | 6}`
  | `mission${0 | 1 | 2}`
  | `drop${0 | 1 | 2}`
  | `stand${0 | 1}`
  | `ramp${0 | 1}`
  | `jackpot${0 | 1}`
  | `orbit${0 | 1}`
  | 'lock'
  | 'start'
  | 'x2'
  | 'x3'
  | 'save'
  | 'kickback'
  | 'extra';

export interface Lamp {
  id: LampId;
  at: Point;
  shape: 'circle' | 'arrow' | 'bar';
  size: number;
  /** Giro en grados; 0 apunta al fondo de la mesa. */
  angle?: number;
  color: string;
  label: string;
}

const pair = (
  id: 'ramp' | 'jackpot' | 'orbit' | 'stand',
  at: Point,
  lamp: Omit<Lamp, 'id' | 'at'>,
): Lamp[] => [
  { ...lamp, id: `${id}0`, at },
  { ...lamp, id: `${id}1`, at: [mirror(at[0]), at[1]], angle: -(lamp.angle ?? 0) },
];

export const LAMPS: readonly Lamp[] = [
  ...(['N', 'O', 'V', 'A'] as const).map(
    (label, i): Lamp => ({
      id: `nova${i as 0 | 1 | 2 | 3}`,
      at: [6.7 + i * 1.7, 35.85],
      shape: 'circle',
      size: 0.5,
      color: '#ffd23f',
      label,
    }),
  ),
  ...([2, 3, 4, 5, 6] as const).map((n, i): Lamp => {
    const a = ((i - 2) * 24 * Math.PI) / 180;
    return {
      id: `bonus${n}`,
      at: [CENTER_X + Math.sin(a) * 4.1, 9.6 + Math.cos(a) * 4.1],
      shape: 'circle',
      size: 0.5,
      color: '#ff8a1f',
      label: `${n}x`,
    };
  }),
  ...(['Meteoros', 'Órbita', 'Despegue'] as const).map(
    (label, i): Lamp => ({
      id: `mission${i as 0 | 1 | 2}`,
      at: [CENTER_X + (i - 1) * 2.3, 16.9 + (i === 1 ? 0.8 : 0)],
      shape: 'circle',
      size: 0.78,
      color: ['#ff3d81', '#22e6ff', '#5dff9b'][i]!,
      label,
    }),
  ),
  ...([0, 1, 2] as const).map(
    (i): Lamp => ({ id: `drop${i}`, at: [8.25 + i, 24.9], shape: 'bar', size: 0.36, color: '#5dff9b', label: '' }),
  ),
  ...pair('orbit', [1.75, 19.3], { shape: 'arrow', size: 0.8, angle: -8, color: '#22e6ff', label: '' }),
  ...pair('ramp', [5.3, 20.6], { shape: 'arrow', size: 0.85, angle: -6, color: '#5dff9b', label: '' }),
  ...pair('jackpot', [5.55, 18.6], { shape: 'circle', size: 0.62, color: '#ff3b30', label: 'Jackpot' }),
  ...pair('stand', [3.35, 20.9], { shape: 'bar', size: 0.42, color: '#c06bff', label: '' }),
  { id: 'lock', at: [11.3, 23.3], shape: 'arrow', size: 0.72, angle: 4, color: '#ff3b30', label: 'Bloqueo' },
  { id: 'start', at: [11.05, 21.2], shape: 'circle', size: 0.62, color: '#ffffff', label: 'Misión' },
  { id: 'x2', at: [8.1, 20.4], shape: 'circle', size: 0.85, color: '#c06bff', label: 'x2' },
  { id: 'x3', at: [8.1, 22.7], shape: 'circle', size: 0.85, color: '#ff4df0', label: 'x3' },
  { id: 'extra', at: [mirror(1.05), 12.4], shape: 'circle', size: 0.46, color: '#ffd23f', label: 'Extra' },
  { id: 'kickback', at: [1.05, 12.4], shape: 'arrow', size: 0.5, color: '#5dff9b', label: '' },
  { id: 'save', at: [CENTER_X, 8.9], shape: 'circle', size: 0.72, color: '#ff8a1f', label: 'Otra vez' },
];
