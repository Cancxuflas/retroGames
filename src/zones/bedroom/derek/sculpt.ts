import { BufferAttribute, BufferGeometry } from 'three';
import { add, dot, length, scale, sub, type V } from './vec';

/** Distancia a una superficie: negativa por dentro. */
export type Shape = (p: V) => number;

// Estas se evalúan cientos de miles de veces: sin crear vectores intermedios.
export const ball = ([x, y, z]: V, radius: number): Shape => (p) => Math.sqrt((p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2) - radius;

/** Esfera estirada en cada eje; la distancia es aproximada, suficiente para esculpir. */
export const egg = (center: V, [a, b, c]: V): Shape => (p) => {
  const x = (p[0] - center[0]) / a;
  const y = (p[1] - center[1]) / b;
  const z = (p[2] - center[2]) / c;
  const k = Math.sqrt(x * x + y * y + z * z);
  const g = Math.sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2);
  return g === 0 ? -Math.min(a, b, c) : (k * (k - 1)) / g;
};

/** Tramo redondo que se estrecha de un extremo al otro. */
export const limb = (from: V, to: V, r0: number, r1: number): Shape => {
  const axis = sub(to, from);
  const size = dot(axis, axis) || 1;
  return (p) => {
    const x = p[0] - from[0];
    const y = p[1] - from[1];
    const z = p[2] - from[2];
    const t = Math.max(0, Math.min(1, (x * axis[0] + y * axis[1] + z * axis[2]) / size));
    const dx = x - axis[0] * t;
    const dy = y - axis[1] * t;
    const dz = z - axis[2] * t;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - (r0 + (r1 - r0) * t);
  };
};

/** Une dos distancias fundiendo la junta, como si fuera barro. */
export const blend = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

/** Convierte una forma en malla con el método de «surface nets». */
export function mesh(shape: Shape, min: V, max: V, cell: number): BufferGeometry {
  const n = [0, 1, 2].map((i) => Math.ceil((max[i]! - min[i]!) / cell) + 1) as V;
  const [nx, ny, nz] = n;
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const values = new Float32Array(nx * ny * nz);
  const point = (i: number, j: number, k: number): V => [min[0] + i * cell, min[1] + j * cell, min[2] + k * cell];
  // Por bloques: lejos de la superficie basta con saber si se está dentro o fuera.
  const block = 5;
  const far = block * cell * 1.5;
  for (let k0 = 0; k0 < nz; k0 += block) for (let j0 = 0; j0 < ny; j0 += block) for (let i0 = 0; i0 < nx; i0 += block) {
    const middle = shape(point(i0 + block / 2, j0 + block / 2, k0 + block / 2));
    const skip = Math.abs(middle) > far;
    for (let k = k0; k < Math.min(nz, k0 + block); k++) for (let j = j0; j < Math.min(ny, j0 + block); j++) for (let i = i0; i < Math.min(nx, i0 + block); i++) {
      values[at(i, j, k)] = skip ? middle : shape(point(i, j, k));
    }
  }

  const ids = new Int32Array(values.length).fill(-1);
  const positions: number[] = [];
  const normals: number[] = [];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const;
  const normalAt = (p: V): V => {
    const e = cell * 0.4;
    const g: V = [
      shape([p[0] + e, p[1], p[2]]) - shape([p[0] - e, p[1], p[2]]),
      shape([p[0], p[1] + e, p[2]]) - shape([p[0], p[1] - e, p[2]]),
      shape([p[0], p[1], p[2] + e]) - shape([p[0], p[1], p[2] - e]),
    ];
    return scale(g, 1 / (length(g) || 1));
  };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const corner = (c: number) => values[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]!;
    let sum: V = [0, 0, 0];
    let hits = 0;
    for (const [a, b] of edges) {
      const va = corner(a);
      const vb = corner(b);
      if (va < 0 === vb < 0) continue;
      const t = va / (va - vb);
      const pa: V = [a & 1, (a >> 1) & 1, a >> 2];
      const pb: V = [b & 1, (b >> 1) & 1, b >> 2];
      sum = add(sum, add(pa, scale(sub(pb, pa), t)));
      hits++;
    }
    if (!hits) continue;
    let p = add(point(i, j, k), scale(sum, cell / hits));
    // Un paso hacia la superficie real borra los escalones de la rejilla.
    p = sub(p, scale(normalAt(p), shape(p)));
    ids[at(i, j, k)] = positions.length / 3;
    positions.push(...p);
    normals.push(...normalAt(p));
  }

  const index: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) index.push(a, c, b, a, d, c);
    else index.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const inside = values[at(i, j, k)]! < 0;
    if (inside !== values[at(i + 1, j, k)]! < 0) quad(ids[at(i, j - 1, k - 1)]!, ids[at(i, j, k - 1)]!, ids[at(i, j, k)]!, ids[at(i, j - 1, k)]!, !inside);
    if (inside !== values[at(i, j + 1, k)]! < 0) quad(ids[at(i - 1, j, k - 1)]!, ids[at(i - 1, j, k)]!, ids[at(i, j, k)]!, ids[at(i, j, k - 1)]!, !inside);
    if (inside !== values[at(i, j, k + 1)]! < 0) quad(ids[at(i - 1, j - 1, k)]!, ids[at(i, j - 1, k)]!, ids[at(i, j, k)]!, ids[at(i - 1, j, k)]!, !inside);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setIndex(index);
  return geometry;
}
