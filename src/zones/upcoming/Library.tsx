import type { Model } from '../../core/Model';
import { Solid } from '../../core/Solid';
import type { BuildingProps } from '../types';

const STONE = '#dfe3ea';

const paint = (m: Model) => {
  m.box([4.4, 0.2, 4.4], [0, 0, 0], '#a9b0c0');
  m.box([4, 0.2, 4], [0, 0.2, -0.1], '#bcc3d1');
  m.box([3.6, 2.2, 3], [0, 0.4, -0.5], '#4d8f7a', undefined, 0.06);
  for (const x of [-1.6, -0.55, 0.55, 1.6]) {
    m.cylinder(0.19, 2.1, [x, 0.4, 1.45], STONE, 0.16);
    m.box([0.5, 0.14, 0.5], [x, 2.45, 1.45], STONE);
  }
  m.box([4, 0.35, 3.8], [0, 2.58, -0.1], STONE, undefined, 0.06);
  m.box([0.95, 1.7, 0.1], [0, 0.4, 1.02], '#6b4632');
  // Pila de libros sobre el tejado.
  const books: [string, number, number][] = [['#e0735f', 3, 0.12], ['#f0c05a', 2.7, -0.16], ['#5b8fd6', 2.4, 0.22]];
  books.forEach(([color, width, turn], i) => {
    const y = 2.93 + i * 0.52;
    m.box([width, 0.5, 2], [0, y, -0.2], color, [0, turn, 0], 0.08);
    m.box([width - 0.2, 0.34, 2.04], [0.12, y + 0.08, -0.18], '#fbf3e2', [0, turn, 0], 0.02);
  });
};
const glow = (m: Model) => {
  for (const x of [-1.15, 1.15]) m.box([0.7, 1.3, 0.06], [x, 0.85, 1.02], '#ffd99a');
};

export default function Library({ open }: BuildingProps) {
  return <Solid paint={paint} glow={glow} open={open} />;
}
