import { BACK, LEFT } from '../layout';
import type { Activity } from './pose';
import type { V } from '../../../core/vec';

type Point = readonly [x: number, z: number];
type Rest = Extract<Activity, 'sit' | 'loaf' | 'sleep' | 'groom' | 'window'>;

/** Sitio donde Derek se queda un rato. */
export interface Place {
  id: string;
  at: V;
  /** Hacia dónde se coloca; 0 mira hacia +z. */
  yaw: number;
  /** Lo que hace allí y con qué frecuencia. */
  rests: Partial<Record<Rest, number>>;
  /** Punto del suelo desde el que sube y al que baja. */
  door: Point;
}

const RUG = { center: [0.1, 0.55], radius: 1.18, height: 0.02 } as const;

export const PLACES: readonly Place[] = [
  { id: 'alfombra', at: [0.1, RUG.height, 0.55], yaw: 0.5, rests: { sit: 3, groom: 3, loaf: 2 }, door: [0.1, 0.55] },
  { id: 'cama', at: [-2, 0.62, BACK + 1.86], yaw: 0.9, rests: { sleep: 5, loaf: 3, groom: 1 }, door: [-1, -0.75] },
  { id: 'ventana', at: [-0.63, 0.51, BACK + 0.3], yaw: 0.4, rests: { window: 6, sleep: 1, loaf: 1 }, door: [-0.1, -1.6] },
  { id: 'silla', at: [1.93, 0.51, BACK + 1.28], yaw: 0.9, rests: { sleep: 3, loaf: 3, sit: 1 }, door: [1.9, -0.55] },
  // A la izquierda del teclado: acompaña, pero deja libres pantalla, teclas y ratón.
  { id: 'escritorio', at: [1.33, 0.765, BACK + 0.5], yaw: 0.35, rests: { loaf: 4, sit: 2 }, door: [1.3, -1.4] },
];

/** Lo que ocupan los muebles en el suelo: x mínima y máxima, z mínima y máxima. */
export const FURNITURE: Record<string, readonly [number, number, number, number]> = {
  cama: [LEFT, -1.51, BACK, -0.38],
  mesilla: [-1.55, -1.05, BACK, BACK + 0.58],
  ventana: [-0.85, 0.65, BACK, BACK + 0.55],
  escritorio: [1.05, 2.95, BACK, BACK + 0.81],
  silla: [1.6, 2.26, BACK + 0.95, BACK + 1.61],
  planta: [2.64, 3.08, -0.17, 0.27],
};

/** Medio cuerpo de ancho: lo que se aparta de los muebles al pasar. */
export const MARGIN = 0.18;

/** Encrucijadas sin sitio propio, para rodear los muebles y dar algún paseo. */
const CROSSINGS: readonly Point[] = [[0.6, -0.8], [-2.2, 1.3], [1.6, 1.4], [2.55, -0.65]];
const NODES: readonly Point[] = [...PLACES.map(({ door }) => door), ...CROSSINGS];

export const floorHeight = (x: number, z: number) =>
  Math.hypot(x - RUG.center[0], z - RUG.center[1]) < RUG.radius ? RUG.height : 0;

/** Si se puede ir en línea recta sin rozar ningún mueble. */
export function isClear(a: Point, b: Point): boolean {
  return Object.values(FURNITURE).every(([x0, x1, z0, z1]) => {
    // Recorta el tramo contra el rectángulo agrandado: si no queda nada, no se cruzan.
    let start = 0;
    let end = 1;
    for (const [from, to, min, max] of [
      [a[0], b[0], x0 - MARGIN, x1 + MARGIN],
      [a[1], b[1], z0 - MARGIN, z1 + MARGIN],
    ] as const) {
      const d = to - from;
      if (Math.abs(d) < 1e-9) {
        if (from <= min || from >= max) return true;
        continue;
      }
      const t = [(min - from) / d, (max - from) / d];
      start = Math.max(start, Math.min(...t));
      end = Math.min(end, Math.max(...t));
    }
    return start >= end;
  });
}

/** Camino más corto entre dos puntos de paso, sin incluir la salida. */
export function route(from: Point, to: Point): Point[] {
  const pending = new Set(NODES);
  const best = new Map<Point, { cost: number; previous: Point | null }>([[from, { cost: 0, previous: null }]]);
  pending.add(from);
  while (pending.size) {
    const known = [...pending].filter((node) => best.has(node));
    if (!known.length) break;
    const node = known.reduce((a, b) => (best.get(b)!.cost < best.get(a)!.cost ? b : a));
    pending.delete(node);
    if (node === to) break;
    for (const next of pending) {
      const cost = best.get(node)!.cost + Math.hypot(next[0] - node[0], next[1] - node[1]);
      if (cost < (best.get(next)?.cost ?? Infinity) && isClear(node, next)) best.set(next, { cost, previous: node });
    }
  }
  const path: Point[] = [];
  for (let node: Point | null = to; node && node !== from; node = best.get(node)?.previous ?? null) path.unshift(node);
  return path;
}

/** Salto entre el suelo y un mueble: sube antes de avanzar, para librar el borde. */
export function leap(from: V, to: V, t: number): V {
  const rising = to[1] >= from[1];
  const climb = rising ? Math.sin((t * Math.PI) / 2) : 1 - Math.cos((t * Math.PI) / 2);
  return [
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * climb + 0.24 * 4 * t * (1 - t),
    from[2] + (to[2] - from[2]) * t,
  ];
}
