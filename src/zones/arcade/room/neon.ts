import { CapsuleGeometry, Color, CurvePath, LineCurve3, TorusGeometry, TubeGeometry, Vector3 } from 'three';
import type { Model, Vec3 } from '../../../core/Model';
import { ROOM } from './layout';

type Point = readonly [number, number];

const CYAN = '#22e6ff';
const VIOLET = '#7a3dff';
const MAGENTA = '#ff2fa8';
const ORANGE = '#ff7a14';
const POWER = 2.2;

/** Color por encima de 1 para que el efecto de resplandor lo recoja. */
const neon = (color: string, power = POWER) => new Color(color).multiplyScalar(power);

const tube = (m: Model, at: Vec3, length: number, color: Color, turn?: Vec3) =>
  m.add(new CapsuleGeometry(0.022, length, 4, 10), color, at, turn);

const ring = (m: Model, at: Vec3, radius: number, color: string) =>
  m.add(new TorusGeometry(radius, 0.02, 8, 48), neon(color), at);

function line(m: Model, points: readonly Point[], color: string, at: Vec3, closed = false) {
  const vectors = points.map(([x, y]) => new Vector3(x, y, 0));
  const path = new CurvePath<Vector3>();
  for (let i = 0; i < (closed ? vectors.length : vectors.length - 1); i++) {
    path.add(new LineCurve3(vectors[i]!, vectors[(i + 1) % vectors.length]!));
  }
  m.add(new TubeGeometry(path as never, 120, 0.021, 8, false), neon(color), at);
}

const MUNCHER: Point[] = [
  [0.3, 0.27],
  [0.2, 0.34],
  [-0.2, 0.34],
  [-0.32, 0.22],
  [-0.32, -0.22],
  [-0.2, -0.34],
  [0.2, -0.34],
  [0.3, -0.27],
  [-0.04, 0],
];
const ANTENNA: Point[] = [
  [-0.14, 0.34],
  [-0.24, 0.52],
];

/** El protagonista de Tragapilas, en neón, comiéndose una fila de puntos. */
function paintMuncher(m: Model, [x, y, z]: Vec3) {
  line(m, MUNCHER, ORANGE, [x, y, z], true);
  line(m, ANTENNA, ORANGE, [x, y, z]);
  ring(m, [x - 0.25, y + 0.55, z], 0.03, ORANGE);
  ring(m, [x - 0.03, y + 0.2, z], 0.03, CYAN);
  for (const dot of [0.5, 0.78, 1.06, 1.34]) ring(m, [x + dot, y, z], 0.055, CYAN);
}

/** Todos los tubos de la sala, en un solo dibujo. */
export function paintNeon(m: Model) {
  const length = ROOM.front - ROOM.back - 0.3;
  const middle = (ROOM.front + ROOM.back) / 2;
  const along: Vec3 = [Math.PI / 2, 0, 0];
  for (const x of [-1, 1]) {
    tube(m, [x * (ROOM.width / 2 - 0.06), ROOM.height - 0.12, middle], length, neon(x < 0 ? MAGENTA : VIOLET, 1.8), along);
    tube(m, [x * (ROOM.width / 2 - 0.05), 0.06, middle], length, neon(VIOLET, 1.3), along);
  }
  const back = ROOM.back + 0.06;
  for (const x of [-1.36, 0, 1.36]) tube(m, [x, 1.15, back], 1.9, neon(CYAN));
  for (let i = 0; i < 5; i++) ring(m, [-2.5 + i * 0.42, 2.72, back], 0.15, CYAN);
  paintMuncher(m, [0.55, 2.72, back]);
}
