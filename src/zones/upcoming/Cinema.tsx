import type { Model } from '../../core/Model';
import { grow, type Point, ribbon, roundCorners } from '../../core/outline';
import { Sign, Solid } from '../../core/Solid';
import type { BuildingProps } from '../types';

/** Curva de la fachada: la sala se abre en abanico hacia ella. */
const front = (x: number) => 2.25 - (x / 3.3) ** 2 * 0.95;
const curve = (reach: number, out: number): Point[] =>
  Array.from({ length: 21 }, (_, i) => {
    const x = -reach + (i / 20) * reach * 2;
    return [x, front(x) + out];
  });
const PLAN = roundCorners([...curve(3.1, 0).toReversed(), [-2.3, -2.2, 0.8], [2.3, -2.2, 0.8]], 0.4, 6);

const paint = (m: Model) => {
  m.slab(grow(PLAN, 0.18), 0.2, [0, 0, 0], '#e9dccb');
  m.slab(PLAN, 3.7, [0, 0.1, 0], '#b8434f', undefined, 0.1);
  m.slab(grow(PLAN, 0.14), 0.24, [0, 3.8, 0], '#f4eadc', undefined, 0.08);
  m.slab(grow(PLAN, -0.35), 0.35, [0, 4, 0], '#cf5c63', undefined, 0.12);
  // Pilastras que siguen la curva.
  for (const x of [-2.95, -2.35, 2.35, 2.95]) m.box([0.16, 3.6, 0.2], [x, 0.2, front(x)], '#8f2f3e');
  for (const x of [-1.2, 0, 1.2]) m.box([1, 1.9, 0.12], [x, 0.2, front(x) + 0.02], '#4a1c2b');
  // Marquesina curva sobre la entrada.
  m.slab(ribbon(curve(2.2, 0.42), 0.95), 1.05, [0, 2.45, 0], '#fbf2e2', undefined, 0.07);
  m.slab(ribbon(curve(2.3, 0.44), 1.08), 0.13, [0, 2.36, 0], '#e2b46f', undefined, 0.04);
  // Claqueta gigante en el tejado.
  m.group([0.2, 4.32, -0.4], [0, 0.22, 0], (clap) => {
    clap.box([2.7, 1.55, 0.3], [0, 0, 0], '#2b2f4c', undefined, 0.1);
    clap.box([2.7, 0.38, 0.32], [0, 1.6, 0], '#fbf6ec', undefined, 0.08);
    for (let i = 0; i < 4; i++) clap.box([0.32, 0.4, 0.34], [-1 + i * 0.68, 1.59, 0], '#2b2f4c');
    clap.group([-1.3, 2.05, 0], [0, 0, 0.24], (arm) => {
      arm.box([2.7, 0.38, 0.32], [1.35, 0, 0], '#fbf6ec', undefined, 0.08);
      for (let i = 0; i < 4; i++) arm.box([0.32, 0.4, 0.34], [0.5 + i * 0.68, -0.01, 0], '#2b2f4c');
    });
  });
};
const glow = (m: Model) => {
  for (const [x, z] of curve(2.2, 0.98)) m.ball(0.065, [x, 2.42, z], '#ffe3a3');
  for (const x of [-1.8, 1.8]) m.box([0.5, 1.4, 0.05], [x, 0.5, front(x) + 0.08], x < 0 ? '#ff9d7a' : '#7ab8ff');
  m.group([0.2, 4.32, -0.4], [0, 0.22, 0], (clap) => {
    for (let i = 0; i < 3; i++) clap.box([2 - i * 0.5, 0.1, 0.04], [-i * 0.25, 1.1 - i * 0.36, 0.16], '#c9d2ff');
  });
};

export default function Cinema({ open }: BuildingProps) {
  return (
    <>
      <Solid paint={paint} glow={glow} open={open} />
      <Sign text="CINE" color="#a32c40" size={[3.4, 0.85]} position={[0, 2.97, 3.16]} />
    </>
  );
}
