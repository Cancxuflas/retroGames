import {
  BufferAttribute,
  type BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  Matrix4,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Point } from './outline';

export type Vec3 = readonly [number, number, number];

const transform = (at: Vec3, turn: Vec3) =>
  new Matrix4().compose(
    new Vector3(...at),
    new Quaternion().setFromEuler(new Euler(...turn)),
    new Vector3(1, 1, 1),
  );

/**
 * Quita los triángulos sin superficie que a veces deja la extrusión. No tienen orientación, así que
 * su color sale inválido y el resplandor lo extiende: la pantalla entera parpadea en negro.
 */
function withoutSlivers(geometry: BufferGeometry): BufferGeometry {
  const normal = geometry.getAttribute('normal');
  const kept: number[] = [];
  for (let i = 0; i < normal.count; i += 3) {
    const flat = [i, i + 1, i + 2].some((v) => Math.hypot(normal.getX(v), normal.getY(v), normal.getZ(v)) < 0.5);
    if (!flat) kept.push(i, i + 1, i + 2);
  }
  if (kept.length < normal.count) geometry.setIndex(kept);
  return geometry;
}

/**
 * Junta muchas piezas sencillas en una sola geometría con el color en los vértices:
 * un edificio entero se dibuja de una vez. En todas, `at` es el centro de la base.
 */
export class Model {
  private readonly parts: BufferGeometry[] = [];

  /** Un color por encima de 1 brilla con el efecto de resplandor. */
  add(geometry: BufferGeometry, color: string | Color, at: Vec3 = [0, 0, 0], turn: Vec3 = [0, 0, 0]): this {
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    if (part !== geometry) geometry.dispose();
    part.deleteAttribute('uv');
    part.clearGroups();
    part.applyMatrix4(transform(at, turn));
    const { r, g, b } = new Color(color);
    const count = part.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
    part.setAttribute('color', new BufferAttribute(colors, 3));
    this.parts.push(part);
    return this;
  }

  box(size: Vec3, at: Vec3, color: string, turn?: Vec3, round = 0.05): this {
    const [w, h, d] = size;
    const radius = Math.min(round, w / 2.01, h / 2.01, d / 2.01);
    return this.add(new RoundedBoxGeometry(w, h, d, 2, radius).translate(0, h / 2, 0), color, at, turn);
  }

  cylinder(radius: number, height: number, at: Vec3, color: string, top = radius, sides = 28, turn?: Vec3): this {
    return this.add(new CylinderGeometry(top, radius, height, sides).translate(0, height / 2, 0), color, at, turn);
  }

  cone(radius: number, height: number, at: Vec3, color: string, sides = 24, turn?: Vec3): this {
    return this.add(new ConeGeometry(radius, height, sides).translate(0, height / 2, 0), color, at, turn);
  }

  /** Losa con el contorno que se le dé, visto desde arriba, y los cantos matados. */
  slab(outline: readonly Point[], height: number, at: Vec3, color: string, turn?: Vec3, round = 0.05): this {
    const bevel = Math.min(round, height / 2.01);
    const shape = new Shape(outline.map(([x, z]) => new Vector2(x, -z)));
    const extruded = new ExtrudeGeometry(shape, {
      depth: height - bevel * 2,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: 2,
    });
    extruded.translate(0, 0, bevel).rotateX(-Math.PI / 2);
    // Paredes curvas lisas, sin perder las aristas de verdad.
    const smooth = toCreasedNormals(extruded, 0.7);
    if (smooth !== extruded) extruded.dispose();
    return this.add(withoutSlivers(smooth), color, at, turn);
  }

  /** Aquí `at` es el centro de la esfera. */
  ball(radius: number, at: Vec3, color: string, squash = 1): this {
    return this.add(new SphereGeometry(radius, 20, 14).scale(1, squash, 1), color, at);
  }

  /** Piezas colocadas respecto a un origen propio, que puede estar girado. */
  group(at: Vec3, turn: Vec3, paint: (model: Model) => void): this {
    const inner = new Model();
    paint(inner);
    this.parts.push(inner.build().applyMatrix4(transform(at, turn)));
    return this;
  }

  build(): BufferGeometry {
    const merged = mergeGeometries(this.parts);
    for (const part of this.parts) part.dispose();
    return merged;
  }
}

/** Geometría de lo que pinte `paint`; quien la pide debe liberarla. */
export function build(paint: (model: Model) => void): BufferGeometry {
  const model = new Model();
  paint(model);
  return model.build();
}
