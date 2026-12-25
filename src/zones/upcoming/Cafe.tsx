import type { Model } from '../../core/Model';
import { Solid } from '../../core/Solid';
import type { BuildingProps } from '../types';

const paint = (m: Model) => {
  m.cylinder(1.95, 0.14, [0, 0, 0], '#7d86ad', 1.95, 40);
  m.cylinder(1.35, 1.05, [0, 0.14, 0], '#3d6d92', 1.35, 40);
  m.cylinder(1.5, 0.12, [0, 1.19, 0], '#e6c79c', 1.5, 40);
  for (const angle of [0.6, 2.2, 3.7, 5.3]) {
    m.cylinder(0.06, 1.1, [Math.cos(angle) * 1.2, 1.3, Math.sin(angle) * 1.2], '#eef0fa');
  }
  // Toldo a rayas: un cono de gajos alternos.
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    m.box([0.98, 0.09, 1.75], [Math.sin(angle) * 0.98, 2.4, Math.cos(angle) * 0.98], i % 2 ? '#f6f1e6' : '#4f9fd6', [0.3, angle, 0], 0.03);
  }
  // Taza gigante.
  m.cylinder(0.95, 0.1, [0, 2.78, 0], '#f6f1e6', 1.05, 32);
  m.cylinder(0.5, 0.95, [0, 2.86, 0], '#ffffff', 0.78, 32);
  m.cylinder(0.68, 0.04, [0, 3.79, 0], '#6b4030', 0.68, 32);
  m.box([0.16, 0.55, 0.2], [1, 3.05, 0], '#ffffff', undefined, 0.07);
  for (const y of [3.05, 3.48]) m.box([0.4, 0.14, 0.2], [0.82, y, 0], '#ffffff', undefined, 0.06);
  for (const angle of [0.2, 1.3, 2.5]) {
    m.cylinder(0.2, 0.09, [Math.cos(angle) * 1.85, 0.75, Math.sin(angle) * 1.85], '#e6a05c');
    m.cylinder(0.05, 0.62, [Math.cos(angle) * 1.85, 0.14, Math.sin(angle) * 1.85], '#c9cde0');
  }
};
const glow = (m: Model) => {
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    m.ball(0.07, [Math.cos(angle) * 1.4, 2.12, Math.sin(angle) * 1.4], '#ffe0a0');
  }
};

export default function Cafe({ open }: BuildingProps) {
  return <Solid paint={paint} glow={glow} open={open} />;
}
