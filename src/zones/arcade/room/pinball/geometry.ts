import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { type Point, type Rail, railAt, TABLE } from '../../../../games/pinball/table';

/** Toda la geometría está en pulgadas y en los ejes de la mesa: x derecha, y fondo, z arriba. */

export function merge(parts: BufferGeometry[]): BufferGeometry {
  // Las piezas extruidas no llevan índice; se igualan todas para poder unirlas.
  const flat = parts.map((part) => (part.index ? part.toNonIndexed() : part));
  const merged = mergeGeometries(flat)!;
  for (const part of [...parts, ...flat]) part.dispose();
  return merged;
}

export function cylinder(at: Point, radius: number, z0: number, z1: number, top = radius, sides = 28) {
  return new CylinderGeometry(top, radius, z1 - z0, sides)
    .rotateX(Math.PI / 2)
    .translate(at[0], at[1], (z0 + z1) / 2);
}

export function ring(at: Point, radius: number, tube: number, z: number) {
  return new TorusGeometry(radius, tube, 10, 36).translate(at[0], at[1], z);
}

/** Pared vertical que sigue una línea, con las esquinas redondeadas. */
export function ribbon(points: readonly Point[], radius: number, z0: number, z1: number) {
  const parts: BufferGeometry[] = [];
  points.forEach((point, i) => {
    parts.push(cylinder(point, radius, z0, z1, radius, 12));
    const next = points[i + 1];
    if (!next) return;
    const dx = next[0] - point[0];
    const dy = next[1] - point[1];
    parts.push(
      new BoxGeometry(Math.hypot(dx, dy), radius * 2, z1 - z0)
        .rotateZ(Math.atan2(dy, dx))
        .translate(point[0] + dx / 2, point[1] + dy / 2, (z0 + z1) / 2),
    );
  });
  return merge(parts);
}

/** Banda de goma de sección redonda. */
export function band(points: readonly Point[], radius: number, z: number) {
  const parts: BufferGeometry[] = [];
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length]!;
    const from = new Vector3(a[0], a[1], z);
    const to = new Vector3(b[0], b[1], z);
    parts.push(new TubeGeometry(new CatmullRomCurve3([from, to]), 1, radius, 10));
    parts.push(ring(a, 0.001, radius, z));
  });
  return merge(parts);
}

/** Lámina recortada, con coordenadas de textura en la misma escala que la serigrafía. */
export function plate(points: readonly Point[], z0: number, z1: number, bevel = 0.04) {
  const shape = new Shape(points.map(([x, y]) => new Vector2(x, y)));
  const geometry = new ExtrudeGeometry(shape, {
    depth: Math.max(0.01, z1 - z0 - bevel * 2),
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 20,
  });
  geometry.translate(0, 0, z0 + bevel);
  const uv = geometry.getAttribute('uv');
  const position = geometry.getAttribute('position');
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, position.getX(i) / TABLE.width, position.getY(i) / TABLE.length);
  }
  return geometry;
}

/** Contorno de una pala: dos círculos unidos por sus tangentes. */
export function flipperOutline(length: number, base: number, tip: number): Point[] {
  const lean = Math.asin((base - tip) / length);
  const points: Point[] = [];
  const arc = (x: number, r: number, from: number, to: number) => {
    for (let i = 0; i <= 14; i++) {
      const a = from + ((to - from) * i) / 14;
      points.push([x + Math.cos(a) * r, Math.sin(a) * r]);
    }
  };
  const edge = Math.PI / 2 - lean;
  arc(length, tip, -edge, edge);
  arc(0, base, edge, Math.PI * 2 - edge);
  return points;
}

/** Marco local de una rampa: posición y lateral en cada punto del recorrido. */
function frameAt(rail: Rail, s: number) {
  const at = new Vector3(...railAt(rail, s));
  const ahead = new Vector3(...railAt(rail, s + 0.3));
  const behind = new Vector3(...railAt(rail, s - 0.3));
  const side = ahead.sub(behind).setZ(0).normalize();
  return { at, side: new Vector3(side.y, -side.x, 0) };
}

/** Raíles de alambre por los que rueda la bola, con sus abrazaderas. */
export function wireRamp(rail: Rail, from: number) {
  const parts: BufferGeometry[] = [];
  const count = 60;
  for (const [offset, height] of [[-0.36, 0.02], [0.36, 0.02], [-0.66, 0.55], [0.66, 0.55]] as const) {
    const points = Array.from({ length: count + 1 }, (_, i) => {
      const { at, side } = frameAt(rail, from + ((rail.length - from) * i) / count);
      return at.addScaledVector(side, offset).add(new Vector3(0, 0, height));
    });
    parts.push(new TubeGeometry(new CatmullRomCurve3(points), 130, 0.065, 7));
  }
  for (let s = from + 0.4; s < rail.length; s += 2.6) {
    const { at, side } = frameAt(rail, s);
    const hoop = [[-0.7, 0.6], [-0.62, 0.1], [-0.3, -0.12], [0.3, -0.12], [0.62, 0.1], [0.7, 0.6]].map(
      ([x, z]) => at.clone().addScaledVector(side, x!).add(new Vector3(0, 0, z)),
    );
    parts.push(new TubeGeometry(new CatmullRomCurve3(hoop), 18, 0.05, 6));
  }
  return merge(parts);
}

/** Tramo de subida, de plástico, con las paredes abiertas en la boca. */
export function rampTrough(rail: Rail, to: number) {
  const rows = 26;
  const profile = [[-1, 0.75], [-0.96, 0.05], [0.96, 0.05], [1, 0.75]] as const;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= rows; i++) {
    const s = (to * i) / rows;
    const { at, side } = frameAt(rail, Math.max(0.3, s));
    if (s < 0.3) at.set(...railAt(rail, s));
    const squeeze = 1 - 0.3 * (i / rows);
    for (const [x, z] of profile) {
      const rise = z > 0.5 ? z * Math.min(1, 0.3 + i / 8) : z;
      positions.push(at.x + side.x * x * squeeze, at.y + side.y * x * squeeze, at.z + rise);
      uvs.push((x + 1) / 2, s / to);
    }
    if (i === rows) continue;
    for (let k = 0; k < 3; k++) {
      const a = i * 4 + k;
      indices.push(a, a + 1, a + 4, a + 1, a + 5, a + 4);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Muelle del lanzador, de una unidad de largo para poder comprimirlo. */
export function spring(radius: number, turns: number) {
  const points = Array.from({ length: turns * 10 + 1 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    return new Vector3(Math.cos(a) * radius, i / (turns * 10), Math.sin(a) * radius);
  });
  return new TubeGeometry(new CatmullRomCurve3(points), turns * 12, 0.045, 5);
}
