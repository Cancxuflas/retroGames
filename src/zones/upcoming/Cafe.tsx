import type { Model } from '../../core/Model';
import { Solid } from '../../core/Solid';
import type { BuildingProps } from '../types';

const around = (count: number, radius: number, start = 0) =>
  Array.from({ length: count }, (_, i) => {
    const angle = start + (i / count) * Math.PI * 2;
    return { angle, x: Math.sin(angle) * radius, z: Math.cos(angle) * radius, i };
  });

const paint = (m: Model) => {
  m.cylinder(2.1, 0.14, [0, 0, 0], '#e9dccb', 2.1, 48);
  m.cylinder(1.3, 1, [0, 0.14, 0], '#3f86b5', 1.38, 48);
  m.cylinder(1.58, 0.12, [0, 1.14, 0], '#e6b27c', 1.58, 48);
  m.cylinder(0.8, 1.2, [0, 1.2, 0], '#35536e', 0.8, 32);
  for (const { x, z } of around(6, 1.28, 0.5)) m.cylinder(0.06, 1.2, [x, 1.2, z], '#f4eadc');
  // Toldo a rayas en gajos.
  for (const { angle, x, z, i } of around(16, 0.98)) {
    m.box([0.76, 0.09, 1.8], [x, 2.42, z], i % 2 ? '#fdf6e8' : '#4f9fd6', [0.3, angle, 0], 0.03);
  }
  m.cylinder(0.98, 0.1, [0, 2.8, 0], '#fdf6e8', 1.08, 40);
  // Taza gigante.
  m.cylinder(0.48, 0.95, [0, 2.88, 0], '#ffffff', 0.78, 40);
  m.cylinder(0.68, 0.04, [0, 3.81, 0], '#6b4030', 0.68, 40);
  m.group([0.78, 3.4, 0], [Math.PI / 2, 0, 0], (handle) => {
    for (const { angle, x, z } of around(12, 0.3)) handle.box([0.18, 0.15, 0.15], [x, -0.07, z], '#ffffff', [0, angle, 0], 0.06);
  });
  for (const { x, z } of around(7, 1.88, 0.4)) {
    m.cylinder(0.2, 0.09, [x, 0.74, z], '#e6a05c');
    m.cylinder(0.05, 0.62, [x, 0.12, z], '#c9cde0');
  }
};
const glow = (m: Model) => {
  for (const { x, z } of around(14, 1.72)) m.ball(0.06, [x, 2.1, z], '#ffe0a0');
};

export default function Cafe({ open }: BuildingProps) {
  return <Solid paint={paint} glow={glow} open={open} />;
}
