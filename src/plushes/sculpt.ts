import { BufferAttribute, BufferGeometry, Color, SphereGeometry, TorusGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ball, blend, egg, limb, mesh, type Shape } from '../core/sculpt';
import type { V } from '../core/vec';
import { type PlushId, plushById } from './kinds';

/** Trozo de tela con su color. Los trozos se funden entre sí con una costura suave. */
interface Patch {
  shape: Shape;
  color: string;
  /** Cuánto se funde con lo anterior: poco, parece cosido encima. */
  melt?: number;
}
/** Pieza dura o bordada que va encima: ojos, nariz, boca. */
interface Trim {
  geometry: BufferGeometry;
  color: string;
  /** Brilla como el plástico; si no, es hilo. */
  shiny?: boolean;
}
interface Design {
  patches: readonly Patch[];
  trims: readonly Trim[];
}

/** Tamaño del punto de la escultura: de cerca y de lejos. */
export const FINE = 0.4;
export const COARSE = 1.1;

const both = (make: (x: 1 | -1) => Shape): Shape => {
  const [a, b] = [make(1), make(-1)];
  return (p) => Math.min(a(p), b(p));
};
const sides = (make: (x: 1 | -1) => Trim[]) => [...make(-1), ...make(1)];

const bead = (at: V, size: V | number, color: string, shiny = true): Trim => {
  const [a, b, c] = typeof size === 'number' ? [size, size, size] : size;
  return { geometry: new SphereGeometry(1, 18, 14).scale(a, b, c).translate(...at), color, shiny };
};
/** Ojo de botón: negro brillante, con su reflejo cosido en blanco. */
const button = ([x, y, z]: V, r: number, iris?: string): Trim[] => [
  ...(iris ? [bead([x, y, z - r * 0.12], [r * 1.35, r * 1.35, r * 0.7], iris)] : []),
  bead([x, y, z + (iris ? r * 0.25 : 0)], [r * (iris ? 0.72 : 1), r, r * 0.7], '#09090b'),
  bead([x + r * 0.32, y + r * 0.42, z + r * (iris ? 0.92 : 0.62)], [r * 0.24, r * 0.24, r * 0.1], '#ffffff', false),
];
/** Puntada en arco: sonrisas y morros. */
const stitch = ([x, y, z]: V, radius: number, from: number, to: number, color: string, thick = 0.13): Trim => ({
  geometry: new TorusGeometry(radius, thick, 6, 20, to - from).rotateZ(from).translate(x, y, z),
  color,
});
const smile = (at: V, radius: number, color: string) => stitch([at[0], at[1] + radius * 0.6, at[2]], radius, Math.PI * 1.2, Math.PI * 1.8, color, 0.16);

const DESIGNS: Record<PlushId, () => Design> = {
  derek: () => {
    const black = '#232025';
    return {
      patches: [
        { shape: egg([0, -3.2, -0.2], [4.9, 5.2, 4.7]), color: black },
        { shape: egg([0, 5, 0.8], [5.5, 4.7, 4.7]), color: black, melt: 0.7 },
        { shape: both((x) => egg([x * 2.7, 3.5, 2.7], [2.8, 2.3, 2.6])), color: black, melt: 1.2 },
        { shape: both((x) => limb([x * 3.1, 8.2, 0.4], [x * 3.9, 10.9, 0.1], 1.8, 0.45)), color: black, melt: 0.7 },
        { shape: both((x) => limb([x * 3.15, 8.6, 1.5], [x * 3.75, 10.2, 0.85], 0.85, 0.2)), color: '#c98d86', melt: 0.15 },
        { shape: both((x) => limb([x * 2.5, -2.6, 2.6], [x * 2.6, -7, 4.2], 1.6, 1.9)), color: black, melt: 0.5 },
        { shape: both((x) => egg([x * 4.4, -6.3, 0.8], [2.2, 2.3, 3.2])), color: black, melt: 0.6 },
        { shape: limb([0, -6.2, -3.8], [3.2, -6.6, -5.6], 1.3, 1.2), color: black, melt: 0.5 },
        { shape: limb([3.2, -6.6, -5.6], [6.3, -6.7, -3.2], 1.2, 0.95), color: black, melt: 0.5 },
        { shape: egg([0, -2.4, 3.5], [2.3, 2.7, 1.3]), color: '#55392f', melt: 0.5 },
        { shape: both((x) => egg([x * 1, 3.1, 5.3], [1.25, 0.95, 0.9])), color: '#37323a', melt: 0.5 },
      ],
      trims: [
        ...sides((x) => button([x * 2.15, 5.5, 5], 0.95, '#a5c63a')),
        bead([0, 3.85, 6.05], [0.5, 0.34, 0.3], '#3a2528'),
        smile([-0.55, 3, 6.05], 0.55, '#8f8790'),
        smile([0.55, 3, 6.05], 0.55, '#8f8790'),
      ],
    };
  },
  robot: () => {
    const orange = '#f0842c';
    const box = (at: V, half: V, round: number): Shape => (p) => {
      const q = [0, 1, 2].map((i) => Math.abs(p[i]! - at[i]!) - half[i]! + round) as V;
      return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(...q), 0) - round;
    };
    return {
      patches: [
        { shape: box([0, -3.4, 0], [4, 4, 3.4], 2), color: orange },
        { shape: box([0, 4.6, 0], [5.6, 4.5, 4.4], 2.2), color: orange, melt: 0.5 },
        { shape: box([0, 4.5, 3.5], [4.5, 3.3, 1.5], 1.2), color: '#2b2440', melt: 0.25 },
        { shape: box([0, -3.2, 3], [2.4, 2.1, 0.95], 0.7), color: '#ffe1a8', melt: 0.25 },
        { shape: both((x) => limb([x * 4, -1.4, 0.2], [x * 6.2, -4, 0.8], 1.25, 1.75)), color: '#ffb04d', melt: 0.4 },
        { shape: both((x) => egg([x * 2.7, -8, 0.9], [2.3, 1.8, 2.9])), color: '#ffb04d', melt: 0.4 },
        { shape: limb([0, 8.6, 0], [0, 10.6, 0], 0.55, 0.5), color: '#ffb04d', melt: 0.4 },
        { shape: ball([0, 11.6, 0], 1.45), color: '#35d3e6', melt: 0.2 },
        { shape: both((x) => egg([x * 5.7, 4.6, 0], [0.9, 1.8, 1.8])), color: '#35d3e6', melt: 0.25 },
      ],
      trims: [
        ...sides((x) => [bead([x * 1.9, 5.2, 5], [0.95, 1.15, 0.35], '#45e6f2'), bead([x * 1.9 + 0.3, 5.65, 5.28], [0.25, 0.28, 0.12], '#ffffff', false)]),
        smile([0, 2.7, 5.02], 1.3, '#45e6f2'),
        bead([-0.9, -2.6, 3.95], [0.45, 0.45, 0.2], '#e0483e'),
        bead([0.9, -2.6, 3.95], [0.45, 0.45, 0.2], '#3aa0e0'),
      ],
    };
  },
  serpiente: () => {
    const coil = (radius: number, y: number, r: number, turns = Math.PI * 2, start = 0): Shape => (p) => {
      const angle = Math.atan2(p[2], p[0]);
      const t = ((angle - start + Math.PI * 4) % (Math.PI * 2)) / (Math.PI * 2);
      if (t * Math.PI * 2 > turns) return 9;
      return Math.hypot(Math.hypot(p[0], p[2]) - radius, p[1] - y) - r;
    };
    const green = '#49b86a';
    return {
      patches: [
        { shape: coil(5.1, -4.1, 2.95), color: green },
        { shape: coil(2.9, 0.2, 2.75), color: green, melt: 0.5 },
        { shape: limb([0, 0.8, -1.4], [0, 5, 1.6], 2.7, 2.6), color: green, melt: 0.8 },
        { shape: egg([0, 7.2, 3.1], [3.8, 3.2, 4]), color: green, melt: 1 },
        { shape: egg([0, 5.9, 4.6], [2.9, 1.7, 2.7]), color: '#d9f0a6', melt: 0.4 },
        { shape: limb([6.4, -4.6, 1.6], [9, -5.6, 5], 1.8, 0.7), color: green, melt: 1 },
      ],
      trims: [
        ...sides((x) => button([x * 2.2, 8.6, 5.6], 0.95)),
        smile([0, 6, 7.1], 1.2, '#2b6b3f'),
        { geometry: new SphereGeometry(1, 12, 8).scale(0.42, 0.14, 1.3).translate(0, 5.4, 7.9), color: '#e0506a' },
        ...sides((x) => [bead([x * 1.1, 7.6, 7], [0.18, 0.18, 0.1], '#2b6b3f', false)]),
      ],
    };
  },
  alien: () => {
    const purple = '#9a63e0';
    return {
      patches: [
        { shape: egg([0, 1.8, 0], [6.3, 5.9, 5.8]), color: purple },
        { shape: both((x) => limb([x * 3.8, -2.6, 1.6], [x * 5, -6.4, 2.3], 1.9, 1.7)), color: purple, melt: 0.9 },
        { shape: both((x) => limb([x * 1.4, -3, 3], [x * 1.7, -6.8, 4], 1.8, 1.65)), color: '#b98af2', melt: 0.7 },
        { shape: both((x) => limb([x * 2.6, -2.8, -2.4], [x * 3, -6.5, -3.4], 1.9, 1.7)), color: purple, melt: 0.9 },
        { shape: both((x) => limb([x * 2.4, 6.4, 0], [x * 3.5, 8.6, 0], 0.6, 0.5)), color: purple, melt: 0.5 },
        { shape: both((x) => ball([x * 3.7, 9.1, 0], 1.35)), color: '#6df0a8', melt: 0.15 },
        { shape: egg([0, 0, 4], [3.3, 2.7, 2.2]), color: '#d6bcff', melt: 0.5 },
      ],
      trims: [
        ...button([0, 3.7, 5.35], 1.75, '#ffffff'),
        ...sides((x) => button([x * 3.4, 3, 4.75], 0.8)),
        smile([0, 0, 6.15], 1.4, '#5a2f96'),
        { geometry: new SphereGeometry(0.4, 8, 6).scale(0.8, 1, 0.5).translate(-0.7, -0.75, 6.2), color: '#ffffff' },
      ],
    };
  },
  toro: () => {
    const brown = '#a5613a';
    const mask = '#d9432f';
    return {
      patches: [
        { shape: egg([0, -3, 0], [5.4, 5.2, 4.8]), color: brown },
        { shape: egg([0, -3.2, 2.2], [3.6, 3.7, 3.2]), color: '#dba877', melt: 0.4 },
        { shape: egg([0, 5, 0.3], [5, 4.7, 4.6]), color: mask, melt: 0.6 },
        { shape: egg([0, 3.4, 4.1], [3.1, 2.3, 2.4]), color: '#e8bf95', melt: 0.35 },
        { shape: both((x) => limb([x * 3.6, 7.6, 0], [x * 5.6, 8.4, 0.3], 1.5, 1.2)), color: '#f3e6c8', melt: 0.3 },
        { shape: both((x) => limb([x * 5.6, 8.4, 0.3], [x * 5.9, 10.4, 0.8], 1.2, 0.45)), color: '#f3e6c8', melt: 0.4 },
        { shape: both((x) => egg([x * 5.3, 5.3, 0], [1.8, 1, 1.1])), color: brown, melt: 0.3 },
        { shape: both((x) => limb([x * 4.2, -0.6, 0.8], [x * 5.7, -2.6, 2.6], 1.7, 1.75)), color: brown, melt: 0.6 },
        { shape: both((x) => egg([x * 5.85, -3.2, 3.2], [1.75, 1.55, 1.75])), color: '#f2c230', melt: 0.2 },
        { shape: both((x) => egg([x * 3.2, -7.1, 2.4], [2.35, 2.1, 2.9])), color: brown, melt: 0.6 },
        { shape: both((x) => egg([x * 3.3, -7.2, 4.4], [1.8, 1.7, 1.2])), color: '#f2c230', melt: 0.2 },
      ],
      trims: [
        ...sides((x) => [bead([x * 1.95, 6.1, 4.25], [1.3, 1.15, 0.5], '#fff3dc', false), ...button([x * 1.85, 6, 4.75], 0.7)]),
        ...sides((x) => [bead([x * 1, 3.9, 6.35], [0.4, 0.28, 0.18], '#6b3a26', false)]),
        stitch([0, 3, 6.3], 0.75, 0, Math.PI * 2, '#e7b93a', 0.2),
        ...sides((x) => [stitch([x * 1.9, 7.1, 4.55], 1.1, Math.PI * (x > 0 ? 0.35 : 0.3), Math.PI * (x > 0 ? 0.7 : 0.65), '#7d1f17', 0.2)]),
      ],
    };
  },
  estrella: () => {
    const yellow = '#f6c945';
    const points = Array.from({ length: 5 }, (_, i) => (i / 5) * Math.PI * 2 + Math.PI / 2);
    return {
      patches: [
        { shape: egg([0, 0, 0], [4.8, 4.8, 3.7]), color: yellow },
        ...points.map((a): Patch => ({
          shape: (p) => limb([Math.cos(a) * 3, Math.sin(a) * 3, 0], [Math.cos(a) * 8, Math.sin(a) * 8, 0], 3.1, 1)([p[0], p[1], p[2] * 1.12]),
          color: yellow,
          melt: 1.6,
        })),
        { shape: both((x) => egg([x * 2.7, -0.8, 2.9], [1.05, 0.75, 0.8])), color: '#f39a72', melt: 0.25 },
      ],
      trims: [
        ...sides((x) => button([x * 1.6, 0.9, 3.45], 0.72)),
        smile([0, -0.7, 3.75], 1.05, '#8a5a12'),
        // La costura que une las dos caras.
        ...points.map((a): Trim => ({
          geometry: new SphereGeometry(1, 8, 6).scale(0.5, 0.5, 0.22).translate(Math.cos(a) * 5.6, Math.sin(a) * 5.6, 2.35),
          color: '#ffe796',
        })),
      ],
    };
  },
};

/** Añade a una pieza el color y cuánto tiene de tela (1), de hilo (0,5) o de plástico (0). */
function dress(geometry: BufferGeometry, color: (i: number) => Color, cloth: number) {
  const { count } = geometry.getAttribute('position');
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) color(i).toArray(colors, i * 3);
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.setAttribute('cloth', new BufferAttribute(new Float32Array(count).fill(cloth), 1));
  geometry.deleteAttribute('uv');
  return geometry;
}

/** Esculpe un peluche, en centímetros y centrado igual que su cuerpo de la física. */
export function sculptPlush(id: PlushId, cell = FINE): BufferGeometry {
  const { stuffing } = plushById(id);
  const { patches, trims } = DESIGNS[id]();
  const whole: Shape = (p) => {
    let d = 9;
    for (const { shape, melt = 0.5 } of patches) d = blend(d, shape(p), melt);
    return d;
  };
  const body = mesh(whole, [-10.5, -11.5, -9.5], [10.5, 14, 9.5], cell);
  const position = body.getAttribute('position');
  const colors = patches.map(({ color }) => new Color(color));
  const seam = new Color();
  dress(
    body,
    (i) => {
      const p: V = [position.getX(i), position.getY(i), position.getZ(i)];
      let first = 0;
      let nearest = Infinity;
      let second = Infinity;
      patches.forEach(({ shape }, k) => {
        const d = shape(p);
        if (d < nearest) {
          if (patches[k]!.color !== patches[first]!.color) second = nearest;
          nearest = d;
          first = k;
        } else if (d < second && patches[k]!.color !== patches[first]!.color) second = d;
      });
      // Donde se juntan dos telas queda el surco oscuro de la costura.
      const gap = Math.min(1, (second - nearest) / 0.45);
      return seam.copy(colors[first]!).multiplyScalar(0.5 + 0.5 * gap);
    },
    1,
  );
  const parts = [body, ...trims.map(({ geometry, color, shiny }) => {
    const tint = new Color(color);
    return dress(geometry, () => tint, shiny ? 0 : 0.5);
  })];
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  const middle = [0, 1, 2].map((axis) => stuffing.reduce((sum, item) => sum + item[axis]!, 0) / stuffing.length) as V;
  return merged.translate(-middle[0], -middle[1], -middle[2]);
}
