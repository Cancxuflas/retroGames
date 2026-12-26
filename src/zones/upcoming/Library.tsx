import type { Model } from '../../core/Model';
import { grow, roundCorners, roundedRect } from '../../core/outline';
import { Solid } from '../../core/Solid';
import type { BuildingProps } from '../types';

const STONE = '#f6ecdd';
/** Media planta: la biblioteca es un libro abierto, con dos alas que se unen en el lomo. */
const WING = roundCorners([[0, -1.7, 0.1], [2.7, -1.5, 0.7], [2.7, 1.3, 0.7], [0, 1.1, 0.1]], 0.4, 10);
const TILT = 0.17;

const paint = (m: Model) => {
  m.slab(roundedRect(6, 4.3, 1.3, 10), 0.16, [0, 0, 0], '#e9dccb');
  m.slab(roundedRect(5.5, 3.8, 1.1, 10), 0.16, [0, 0.16, 0], '#dccdba');
  for (const side of [-1, 1]) {
    const wing = WING.map(([x, z]) => [x * side, z] as const);
    m.group([0, 0.3, 0], [0, -side * 0.13, 0], (half) => {
      half.slab(wing, 2.25, [0, 0, 0], '#4f9a84', undefined, 0.06);
      for (const x of [0.75, 1.45, 2.15]) {
        half.cylinder(0.13, 2.2, [side * x, 0, 1.45], STONE, 0.11);
        half.box([0.36, 0.12, 0.36], [side * x, 2.1, 1.45], STONE);
      }
      // Tapa y páginas, que suben hacia fuera.
      half.group([0, 2.24, 0.1], [0, 0, side * TILT], (page) => {
        page.slab(grow(wing, 0.36), 0.14, [0, 0, 0], '#2f7566', undefined, 0.05);
        page.slab(grow(wing, 0.2), 0.34, [0, 0.14, 0], '#fdf6e8', undefined, 0.1);
        for (let i = 0; i < 5; i++) {
          page.box([i === 4 ? 1.1 : 1.75, 0.03, 0.12], [side * (i === 4 ? 1.1 : 1.45), 0.47, -1.1 + i * 0.46], '#c9bda9', undefined, 0.01);
        }
      });
    });
  }
  m.box([0.95, 1.75, 0.3], [0, 0.3, 1.12], '#7a4f38', undefined, 0.06);
  // Marcapáginas que cae por delante, sobre la puerta.
  m.box([0.42, 0.06, 3.3], [0, 2.86, 0.15], '#e0664f', undefined, 0.02);
  m.box([0.42, 0.75, 0.06], [0, 2.14, 1.78], '#e0664f', undefined, 0.02);
};
const glow = (m: Model) => {
  for (const side of [-1, 1]) {
    m.group([0, 0.3, 0], [0, -side * 0.13, 0], (half) => {
      for (const x of [1.1, 1.8]) half.box([0.46, 1.35, 0.06], [side * x, 0.4, 1.2], '#ffd99a', undefined, 0.02);
    });
  }
};

export default function Library({ open }: BuildingProps) {
  return <Solid paint={paint} glow={glow} open={open} />;
}
