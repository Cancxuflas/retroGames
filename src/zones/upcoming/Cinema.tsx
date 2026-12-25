import type { Model } from '../../core/Model';
import { Sign, Solid } from '../../core/Solid';
import type { BuildingProps } from '../types';

const paint = (m: Model) => {
  m.box([6.8, 3.9, 4.6], [0, 0, -0.2], '#8d3342', undefined, 0.12);
  m.box([7, 0.3, 4.9], [0, 3.85, -0.1], '#d9b27a', undefined, 0.08);
  m.box([7, 0.25, 4.9], [0, 0, -0.05], '#4f2131');
  // Marquesina que sobresale sobre la entrada.
  m.box([5.4, 1.15, 0.8], [0, 2.35, 2.2], '#f3e6cf', undefined, 0.08);
  m.box([5.6, 0.16, 0.95], [0, 2.25, 2.2], '#d9b27a');
  for (const x of [-1.05, 0, 1.05]) m.box([0.9, 1.9, 0.1], [x, 0.25, 2.12], '#3a1826');
  for (const x of [-2.5, 2.5]) m.box([1.1, 1.6, 0.08], [x, 0.5, 2.13], '#d9b27a');
  // Claqueta gigante en el tejado.
  m.box([2.9, 1.7, 0.3], [0, 4.15, -0.1], '#20233c');
  m.box([2.9, 0.42, 0.32], [0, 5.9, -0.1], '#eef0fa');
  m.box([2.9, 0.42, 0.32], [0.12, 6.5, -0.1], '#eef0fa', [0, 0, 0.2]);
  for (let i = 0; i < 4; i++) {
    m.box([0.34, 0.44, 0.34], [-1.1 + i * 0.72, 5.89, -0.1], '#20233c');
    m.box([0.34, 0.44, 0.34], [-1 + i * 0.72, 6.26 + i * 0.146, -0.1], '#20233c', [0, 0, 0.2]);
  }
};
const glow = (m: Model) => {
  for (let i = 0; i < 15; i++) m.ball(0.075, [-2.59 + i * 0.37, 2.33, 2.7], '#ffe3a3');
  for (const x of [-2.5, 2.5]) m.box([0.9, 1.4, 0.04], [x, 0.6, 2.18], x < 0 ? '#ff9d7a' : '#7ab8ff');
  for (let i = 0; i < 3; i++) m.box([2.2 - i * 0.5, 0.1, 0.04], [-i * 0.25, 5.3 - i * 0.4, 0.07], '#c9d2ff');
};

export default function Cinema({ open }: BuildingProps) {
  return (
    <>
      <Solid paint={paint} glow={glow} open={open} />
      <Sign text="CINE" color="#8d2437" size={[4.4, 0.95]} position={[0, 2.93, 2.62]} />
    </>
  );
}
