import type { Solid } from '../../../plushes/physics';
import { BACK, LAMP, LEFT, ROOM } from '../layout';

/** Metros por unidad de la física: los peluches abultan más que en la máquina, para que luzcan. */
export const SCALE = 0.019;

/** Muebles como cajas, en metros: x, y, z mínimas y máximas. */
const BOXES: readonly Solid[] = [
  [LEFT, -LEFT, -1, 0, BACK, -BACK],
  // Alfombra
  [-0.75, 0.95, -1, 0.02, -0.3, 1.4],
  // Cama: colchón, manta, almohadas y cabecero
  [LEFT + 0.05, LEFT + 1.67, 0, 0.58, BACK, BACK + 2.12],
  [LEFT + 0.03, LEFT + 1.69, 0, 0.62, BACK + 1.61, BACK + 2.11],
  [LEFT + 0.18, LEFT + 1.54, 0, 0.66, BACK + 0.16, BACK + 0.56],
  [LEFT + 0.05, LEFT + 1.67, 0, 1.05, BACK, BACK + 0.12],
  // Mesilla y lámpara
  [-1.55, -1.05, 0, 0.54, BACK + 0.12, BACK + 0.56],
  [LAMP[0] - 0.16, LAMP[0] + 0.16, 0.5, 1.1, LAMP[2] - 0.16, LAMP[2] + 0.16],
  // Banco de la ventana y su cojín
  [-0.85, 0.65, 0, 0.51, BACK, BACK + 0.54],
  [0.24, 0.6, 0.45, 0.82, BACK + 0.06, BACK + 0.26],
  // Escritorio, monitor y torre
  [1.05, 2.95, 0.68, 0.76, BACK + 0.03, BACK + 0.81],
  [1.59, 2.51, 0.74, 1.45, BACK + 0.3, BACK + 0.42],
  [2.67, 2.87, 0, 0.48, BACK + 0.25, BACK + 0.67],
  // Silla
  [1.68, 2.18, 0, 0.51, BACK + 1.04, BACK + 1.52],
  [1.62, 1.76, 0.48, 1.08, BACK + 0.98, BACK + 1.44],
  // Baldas y lo que tienen encima
  [1.2, 2.3, 1.58, 1.655, BACK, BACK + 0.25],
  [1.28, 1.64, 1.64, 1.9, BACK, BACK + 0.21],
  [1.85, 2.11, 1.64, 1.745, BACK, BACK + 0.22],
  [1.9, 2.9, 2.02, 2.095, BACK, BACK + 0.25],
  [2.45, 2.82, 2.08, 2.35, BACK, BACK + 0.21],
  [2, 2.16, 2.08, 2.35, BACK, BACK + 0.21],
  // Planta
  [2.66, 3.06, 0, 0.35, -0.15, 0.25],
  [2.76, 2.96, 0.3, 1, -0.05, 0.15],
];

export const SOLIDS: readonly Solid[] = BOXES.map((box) => box.map((value) => value / SCALE) as unknown as Solid);
export const WALLS = { x: ROOM.width / 2 / SCALE, z: ROOM.depth / 2 / SCALE } as const;

type V = readonly [number, number, number];

/** Altura de lo que hay justo debajo de un punto. */
export function heightBelow(x: number, y: number, z: number): number {
  let top = 0;
  for (const [x0, x1, , y1, z0, z1] of SOLIDS) if (x > x0 && x < x1 && z > z0 && z < z1 && y1 <= y) top = Math.max(top, y1);
  return top;
}

/**
 * Dónde sostener un peluche para que quede sobre lo que señala el puntero: el primer
 * mueble, pared o suelo que toca el rayo, separado lo que abulta el peluche.
 */
export function aimAt(from: V, ahead: V, reach: number): [number, number, number] {
  let nearest = Infinity;
  let normal: V = [0, 1, 0];
  const hit = (t: number, face: V) => {
    if (t > 0 && t < nearest) [nearest, normal] = [t, face];
  };
  // Las dos paredes que se ven; las otras dos están abiertas.
  if (ahead[0] < 0) hit((-WALLS.x - from[0]) / ahead[0], [1, 0, 0]);
  if (ahead[2] < 0) hit((-WALLS.z - from[2]) / ahead[2], [0, 0, 1]);
  for (const box of SOLIDS) {
    let enter = -Infinity;
    let leave = Infinity;
    let face: V = [0, 1, 0];
    for (const axis of [0, 1, 2] as const) {
      const [a, b] = [box[axis * 2]!, box[axis * 2 + 1]!].map((edge) => (edge - from[axis]) / (ahead[axis] || 1e-9)) as [number, number];
      if (Math.min(a, b) > enter) {
        enter = Math.min(a, b);
        face = [0, 1, 2].map((i) => (i === axis ? -Math.sign(ahead[axis]) : 0)) as unknown as V;
      }
      leave = Math.min(leave, Math.max(a, b));
    }
    if (enter <= leave) hit(enter, face);
  }
  if (nearest === Infinity) nearest = 0;
  const point = [0, 1, 2].map((i) => from[i]! + ahead[i]! * nearest + normal[i]! * reach) as [number, number, number];
  return within([point[0], point[1] + 3, point[2]], reach);
}

/**
 * Siguiente punto al que llevar un peluche cogido: por encima de los muebles que haya de
 * camino, como haría una mano, en vez de arrastrarlo contra su lateral.
 */
export function stepTowards(from: V, to: V, reach: number): [number, number, number] {
  const high = Math.max(from[1], to[1]);
  const side = reach * 0.75;
  let top = -Infinity;
  for (let i = 0; i <= 10; i++) {
    const x = from[0] + ((to[0] - from[0]) * i) / 10;
    const z = from[2] + ((to[2] - from[2]) * i) / 10;
    for (const [a, b] of [[0, 0], [side, 0], [-side, 0], [0, side], [0, -side]] as const) top = Math.max(top, heightBelow(x + a, high, z + b));
  }
  const pass = Math.min(high, top + reach);
  if (from[1] < pass - 2) return [from[0], pass + 1, from[2]];
  return [to[0], Math.max(to[1], pass), to[2]];
}

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));
/** Deja el punto dentro de la habitación. */
export const within = ([x, y, z]: V, reach: number): [number, number, number] => [
  clamp(x, WALLS.x - reach),
  Math.max(reach, Math.min(ROOM.height / SCALE - reach, y)),
  clamp(z, WALLS.z - reach),
];
