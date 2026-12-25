import type { Model } from '../../core/Model';
import { Solid } from '../../core/Solid';
import type { BuildingProps } from '../types';

const WALL = '#f0dcc4';
const ROOF = '#c4573f';
const WOOD = '#8a5638';

const paint = (m: Model) => {
  m.box([4.4, 2.4, 4], [0, 0, 0], WALL, undefined, 0.1);
  m.box([4.6, 0.25, 4.2], [0, 0, 0], '#9a8f9c');
  // Hastial escalonado bajo un tejado a dos aguas.
  for (let i = 0; i < 6; i++) m.box([4.2 - i * 0.68, 0.32, 3.8], [0, 2.35 + i * 0.27, 0], WALL, undefined, 0.02);
  for (const side of [-1, 1]) {
    m.box([3.15, 0.2, 4.6], [side * 1.22, 3.08, 0], ROOF, [0, 0, -side * 0.68], 0.06);
  }
  m.box([0.55, 1.5, 0.55], [1.3, 2.9, -0.9], '#a4614c');
  m.box([1, 1.75, 0.14], [-1.1, 0.2, 2], WOOD);
  m.ball(0.06, [-0.75, 1.05, 2.12], '#ffd98a');
  m.box([1.3, 0.16, 0.6], [-1.1, 0, 2.35], '#b7aab5');
  // Ventana con jardinera.
  m.box([1.7, 1.35, 0.12], [0.95, 0.85, 2], WOOD);
  m.box([1.8, 0.3, 0.4], [0.95, 0.55, 2.15], WOOD);
  for (let i = 0; i < 6; i++) {
    m.ball(0.17, [0.25 + i * 0.28, 0.93, 2.2], i % 2 ? '#e8798a' : '#5fae78');
  }
};
const glow = (m: Model) => {
  for (const x of [0.57, 1.33]) {
    for (const y of [1.05, 1.62]) m.box([0.68, 0.5, 0.06], [x, y, 2.05], '#ffc877', undefined, 0.02);
  }
  m.cylinder(0.42, 0.08, [0, 3.1, 1.88], '#ffc877', 0.42, 24, [Math.PI / 2, 0, 0]);
  m.ball(0.12, [-0.35, 1.9, 2.15], '#ffd9a0');
};

export default function House({ open }: BuildingProps) {
  return <Solid paint={paint} glow={glow} open={open} />;
}
