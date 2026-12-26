import type { Model } from '../../core/Model';
import { grow, roundCorners, roundedRect } from '../../core/outline';
import { Sign, Solid } from '../../core/Solid';
import type { BuildingProps } from '../types';

const SCREENS = ['#ff5a4f', '#ff9a3d', '#3dff9a', '#ff4d8d', '#a86bff', '#4b9dff'];
const screenX = (i: number) => (i < 3 ? -3 : 1.55) + (i % 3) * 0.78;

/** Planta con las esquinas muy curvas y la fachada recta donde va el rótulo. */
const PLAN = roundCorners([[-4.2, -1.3], [-2.6, -2.35], [3.4, -2.35], [4.2, -0.6], [3.6, 2.15], [-3.7, 2.15]], 1.3, 12);
const RECESSED = grow(PLAN, -0.28);

const paint = (m: Model) => {
  m.slab(grow(PLAN, 0.18), 0.2, [0, 0, 0], '#e9dccb');
  // Bajo acristalado y, volando sobre él, la planta de color.
  m.slab(RECESSED, 2.1, [0, 0.2, 0], '#1b1440');
  m.slab(PLAN, 1.5, [0, 2.3, 0], '#5a3fae', undefined, 0.12);
  m.slab(grow(PLAN, 0.14), 0.24, [0, 3.8, 0], '#f4eadc', undefined, 0.08);
  m.slab(grow(PLAN, -0.3), 0.08, [0, 4.02, 0], '#7a62c9');
  for (const x of [-3.62, 3.55]) m.cylinder(0.13, 2.1, [x, 0.2, 1.72], '#f4eadc');
  SCREENS.forEach((_, i) => m.box([0.6, 1.45, 0.3], [screenX(i), 0.2, 1.86], '#33246e', undefined, 0.08));
  // Una palanca gigante corona el tejado.
  m.slab(roundedRect(4.7, 2.7, 0.9), 0.42, [-0.1, 4.08, -0.3], '#2a1f5c', undefined, 0.14);
  m.cylinder(0.82, 0.2, [-1.2, 4.48, -0.3], '#171233', 0.62);
  m.cylinder(0.17, 1.4, [-1.2, 4.6, -0.3], '#dfe2f2', 0.17, 16, [0, 0, 0.16]);
  m.ball(0.62, [-1.45, 6.2, -0.3], '#f0384c');
};
const glow = (m: Model) => {
  // Dos líneas de neón rodean el edificio entero.
  m.slab(grow(PLAN, 0.05), 0.09, [0, 2.36, 0], '#ff4fb0', undefined, 0.02);
  m.slab(grow(PLAN, 0.05), 0.09, [0, 3.62, 0], '#2ee6ff', undefined, 0.02);
  for (const x of [-0.95, 0.95]) m.box([0.09, 1.95, 0.1], [x, 0.25, 1.9], '#2ee6ff');
  m.box([1.98, 0.09, 0.1], [0, 2.15, 1.9], '#2ee6ff');
  SCREENS.forEach((color, i) => m.box([0.44, 0.42, 0.05], [screenX(i), 0.98, 2.01], color, undefined, 0.02));
  m.cylinder(0.36, 0.2, [0.5, 4.48, 0.15], '#ffd23f');
  m.cylinder(0.36, 0.2, [1.4, 4.48, -0.45], '#2ee6ff');
};

export default function ArcadeBuilding({ open }: BuildingProps) {
  return (
    <>
      <Solid paint={paint} glow={glow} open={open} />
      <Sign text="Extra Life" font="Monoton" color="#fff2d8" size={[5.6, 0.9]} position={[0, 3.02, 2.18]} open={open} />
    </>
  );
}
