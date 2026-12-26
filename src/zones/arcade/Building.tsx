import type { Model } from '../../core/Model';
import { Sign, Solid } from '../../core/Solid';
import type { BuildingProps } from '../types';

const SCREENS = ['#ff5a4f', '#ff9a3d', '#3dff9a', '#ff4d8d', '#a86bff', '#4b9dff'];

const paint = (m: Model) => {
  m.box([8.2, 3.7, 4.6], [0, 0, -0.1], '#2f2560', undefined, 0.12);
  m.box([8.4, 0.35, 4.9], [0, 3.7, -0.05], '#43358a', undefined, 0.1);
  m.box([8.4, 0.3, 4.9], [0, 0, -0.02], '#1c1540');
  // Huecos de la puerta y los escaparates.
  m.box([2.1, 2.2, 0.1], [0, 0.25, 2.2], '#0d0820');
  for (const x of [-2.6, 2.6]) m.box([2.6, 1.7, 0.1], [x, 0.6, 2.2], '#0d0820');
  // Máquinas del escaparate.
  SCREENS.forEach((_, i) => {
    const x = (i < 3 ? -3.45 : 1.75) + (i % 3) * 0.85;
    m.box([0.62, 1.2, 0.16], [x, 0.65, 2.26], '#1a1238');
  });
  // Una palanca gigante corona el tejado.
  m.box([4.4, 0.4, 2.8], [0, 4.05, -0.2], '#1c1540', undefined, 0.15);
  m.cylinder(0.75, 0.22, [-0.9, 4.45, -0.2], '#12102a');
  m.cylinder(0.17, 1.5, [-0.9, 4.6, -0.2], '#cfd2e6', 0.17, 16, [0, 0, 0.14]);
  m.ball(0.62, [-1.13, 6.35, -0.2], '#ff3d4f');
};
const glow = (m: Model) => {
  const edge = (w: number, h: number, x: number, y: number, color: string) =>
    m.box([w, h, 0.09], [x, y, 2.28], color, undefined, 0.03);
  edge(8.2, 0.09, 0, 3.6, '#ff4fb0');
  for (const x of [-4.05, 4.05]) edge(0.09, 3.3, x, 0.3, '#ff4fb0');
  edge(2.4, 0.08, 0, 2.5, '#2ee6ff');
  for (const x of [-1.16, 1.16]) edge(0.08, 2.25, x, 0.25, '#2ee6ff');
  SCREENS.forEach((color, i) => {
    const x = (i < 3 ? -3.45 : 1.75) + (i % 3) * 0.85;
    m.box([0.44, 0.42, 0.04], [x, 1.25, 2.35], color, undefined, 0.01);
  });
  m.cylinder(0.36, 0.2, [0.75, 4.45, 0.25], '#ffd23f');
  m.cylinder(0.36, 0.2, [1.6, 4.45, -0.35], '#2ee6ff');
};

export default function ArcadeBuilding({ open }: BuildingProps) {
  return (
    <>
      <Solid paint={paint} glow={glow} open={open} />
      <Sign text="Extra Life" font="Monoton" color="#ffe9c9" size={[5.4, 0.86]} position={[0, 3.08, 2.24]} open={open} />
    </>
  );
}
