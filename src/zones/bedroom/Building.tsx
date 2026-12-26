import type { Model } from '../../core/Model';
import { grow, type Point, roundCorners } from '../../core/outline';
import { Solid } from '../../core/Solid';
import type { BuildingProps } from '../types';

const WALL = '#f6e7d2';
const ROOF = '#d4694a';
const WOOD = '#9a6242';
const TRIM = '#f4eadc';

const BODY = roundCorners([[-2.1, -1.9], [1.7, -1.9], [1.7, 1.9], [-2.1, 1.9]], 0.5);
/** Ala baja y curva, con el mismo alero claro y el mismo tejado verde que el centro comercial. */
const WING = roundCorners([[1, -1.6], [2.8, -1.6, 1], [3.1, 1.5, 1.2], [1, 1.5]], 0.2, 12);
/** Alzado del hastial: aquí la segunda coordenada es la altura, hacia abajo. */
const GABLE: Point[] = [[-1.95, 0], [1.95, 0], [0, -1.62]];

const paint = (m: Model) => {
  m.slab(grow(BODY, 0.14), 0.18, [0, 0, 0], '#cbbcae');
  m.slab(BODY, 2.45, [0, 0, 0], WALL, undefined, 0.08);
  m.slab(GABLE, 3.5, [-0.2, 2.4, -1.75], WALL, [Math.PI / 2, 0, 0], 0.02);
  // Tejado a dos aguas con las hileras de tejas.
  for (const side of [-1, 1]) {
    m.group([-0.2 + side * 1.17, 3.24, 0], [0, 0, -side * 0.69], (roof) => {
      roof.box([3.05, 0.16, 4.5], [0, 0, 0], ROOF, undefined, 0.07);
      for (let i = 0; i < 6; i++) roof.box([0.1, 0.07, 4.5], [-1.25 + i * 0.5, 0.14, 0], '#bd5539', undefined, 0.03);
    });
  }
  m.cylinder(0.14, 4.5, [-0.2, 4.28, -2.25], '#bd5539', 0.14, 14, [Math.PI / 2, 0, 0]);
  m.box([0.55, 1.5, 0.55], [0.95, 3.1, -0.9], TRIM);
  m.box([0.7, 0.14, 0.7], [0.95, 4.55, -0.9], ROOF);

  m.slab(grow(WING, 0.12), 0.18, [0, 0, 0], '#cbbcae');
  m.slab(WING, 2, [0, 0, 0], WALL, undefined, 0.08);
  m.slab(grow(WING, 0.2), 0.2, [0, 1.98, 0], TRIM, undefined, 0.07);
  m.slab(grow(WING, -0.12), 0.1, [0, 2.14, 0], '#7fa65a');
  for (const [x, z, r] of [[2.2, -0.9, 0.3], [2.6, -0.3, 0.22], [2.3, 0.8, 0.28]] as const) {
    m.ball(r, [x, 2.28 + r * 0.5, z], '#5f8f4b', 0.8);
  }

  // Puerta con su escalón y ventana con jardinera.
  m.box([1.16, 1.86, 0.1], [-1.15, 0.18, 1.88], TRIM);
  m.box([0.96, 1.72, 0.14], [-1.15, 0.18, 1.91], '#3f7f8c', undefined, 0.06);
  m.ball(0.06, [-0.82, 1.02, 2.02], '#ffd98a');
  m.slab(roundCorners([[-0.8, 0], [0.8, 0], [0.8, 0.8], [-0.8, 0.8]], 0.35), 0.14, [-1.15, 0, 1.9], '#e9dccb');
  m.box([1.46, 1.26, 0.1], [0.65, 0.88, 1.88], TRIM);
  m.box([1.6, 0.26, 0.36], [0.65, 0.62, 2.04], WOOD);
  for (let i = 0; i < 6; i++) m.ball(0.16, [0.05 + i * 0.24, 0.96, 2.08], i % 2 ? '#f08a94' : '#6fae6a');
};
const glow = (m: Model) => {
  for (const x of [0.33, 0.97]) {
    for (const y of [0.98, 1.54]) m.box([0.56, 0.48, 0.05], [x, y, 1.93], '#ffc877', undefined, 0.02);
  }
  m.cylinder(0.4, 0.06, [-0.2, 3.15, 1.75], '#ffc877', 0.4, 24, [Math.PI / 2, 0, 0]);
  m.box([1.1, 0.95, 0.05], [2, 0.75, 1.5], '#ffc877', undefined, 0.02);
};

export default function House({ open }: BuildingProps) {
  return <Solid paint={paint} glow={glow} open={open} />;
}
