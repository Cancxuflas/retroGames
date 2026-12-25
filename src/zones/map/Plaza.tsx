import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Mesh, MeshBasicMaterial } from 'three';
import type { Model } from '../../core/Model';
import { reducedMotion } from '../../core/motion';
import { Solid } from '../../core/Solid';
import { ZONES } from '../registry';
import { FLOOR, WALL_HEIGHT } from './layout';

const { width: W, depth: D } = FLOOR;

const floor = (m: Model) => {
  m.box([W + 0.6, 0.7, D + 0.6], [0, -0.78, 0], '#252a52', undefined, 0.14);
  // Baldosas grandes en damero suave.
  const tile = 2;
  for (let i = 0; i < W / tile; i++) {
    for (let j = 0; j < D / tile; j++) {
      const at = [-W / 2 + (i + 0.5) * tile, -0.08, -D / 2 + (j + 0.5) * tile] as const;
      m.box([tile - 0.04, 0.08, tile - 0.04], at, (i + j) % 2 ? '#6d73a6' : '#666c9e', undefined, 0.015);
    }
  }
  m.cylinder(4.3, 0.03, [0.4, 0, 1], '#8d92c4', 4.3, 64);
  m.cylinder(4.05, 0.045, [0.4, 0, 1], '#7980b3', 4.05, 64);
  // Alfombra de cada fachada, con el color de la zona.
  for (const { place } of ZONES) {
    const [x, z] = place.at;
    const reach = place.size[2] / 2 + 0.75;
    m.box(
      [Math.min(2.4, place.size[0] * 0.5), 0.05, 1.3],
      [x + Math.sin(place.facing) * reach, 0, z + Math.cos(place.facing) * reach],
      place.color,
      [0, place.facing, 0],
      0.02,
    );
  }
};

const walls = (m: Model) => {
  m.box([W + 0.6, WALL_HEIGHT, 0.3], [0, 0, -D / 2 - 0.15], '#3a4078', undefined, 0.08);
  m.box([0.3, WALL_HEIGHT, D + 0.6], [-W / 2 - 0.15, 0, 0], '#444b88', undefined, 0.08);
  m.box([W + 0.8, 0.22, 0.5], [0, WALL_HEIGHT, -D / 2 - 0.15], '#8d92c4');
  m.box([0.5, 0.22, D + 0.8], [-W / 2 - 0.15, WALL_HEIGHT, 0], '#8d92c4');
};
const wallGlow = (m: Model) => {
  m.box([W, 0.08, 0.06], [0, WALL_HEIGHT - 0.35, -D / 2 + 0.02], '#ffcf96', undefined, 0.02);
  m.box([0.06, 0.08, D], [-W / 2 + 0.02, WALL_HEIGHT - 0.35, 0], '#ffcf96', undefined, 0.02);
  m.box([W + 0.5, 0.06, 0.06], [0, -0.5, D / 2 + 0.3], '#7f8cff', undefined, 0.02);
  m.box([0.06, 0.06, D + 0.5], [W / 2 + 0.3, -0.5, 0], '#7f8cff', undefined, 0.02);
};

const TREES = [[-3.6, -2.2, 1], [-1.4, -3.7, 0.8], [-3.4, 4.6, 0.9], [3.4, 5.6, 1], [9.7, -1.6, 0.9], [9.8, 8, 0.75], [0.6, 8, 0.8]] as const;
const LAMPS = [[-1.9, -2.6], [1, -2.5], [-4.4, 1.1], [5, 1.4], [-1, 6.6]] as const;
/** Bancos alrededor de la fuente: ángulo desde el centro. */
const BENCHES = [0.35, 1.9, 3.5, 5.1];

const furniture = (m: Model) => {
  for (const [x, z, s] of TREES) {
    m.box([1.3 * s, 0.5, 1.3 * s], [x, 0, z], '#e7dfd3', undefined, 0.1);
    m.cylinder(0.12 * s, 1.2 * s, [x, 0.45, z], '#8a5f45');
    m.ball(0.85 * s, [x, 0.5 + 1.7 * s, z], '#3f9a78', 0.9);
    m.ball(0.6 * s, [x + 0.42 * s, 0.5 + 2.15 * s, z + 0.2 * s], '#54b48b', 0.9);
    m.ball(0.5 * s, [x - 0.4 * s, 0.5 + 2.25 * s, z - 0.15 * s], '#4aa782', 0.9);
  }
  for (const [x, z] of LAMPS) {
    m.cylinder(0.16, 0.12, [x, 0, z], '#30355f');
    m.cylinder(0.05, 2.1, [x, 0.1, z], '#30355f');
  }
  for (const angle of BENCHES) {
    const at = (r: number, y: number) => [0.4 + Math.sin(angle) * r, y, 1 + Math.cos(angle) * r] as const;
    m.box([1.7, 0.12, 0.5], at(3.1, 0.42), '#d79a63', [0, angle, 0]);
    m.box([1.5, 0.42, 0.3], at(3.1, 0), '#4a5088', [0, angle, 0]);
  }
  // Fuente.
  m.cylinder(1.75, 0.5, [0.4, 0, 1], '#dcdff0', 1.85, 48);
  m.cylinder(0.32, 1.25, [0.4, 0.2, 1], '#c6cae2', 0.2, 24);
  m.cylinder(0.25, 0.22, [0.4, 1.4, 1], '#dcdff0', 0.85, 32);
};
const furnitureGlow = (m: Model) => {
  for (const [x, z] of LAMPS) m.ball(0.2, [x, 2.32, z], '#ffd9a0');
  m.cylinder(0.72, 0.03, [0.4, 1.61, 1], '#58c4e8', 0.72, 32);
  m.cylinder(1.62, 0.03, [0.4, 0.49, 1], '#2f8fc0', 1.62, 48);
};

export function Plaza() {
  return (
    <>
      <Solid paint={floor} shadow={false} />
      <Solid paint={walls} glow={wallGlow} shadow={false} />
      <Solid paint={furniture} glow={furnitureGlow} />
      {[0, 1, 2].map((i) => (
        <Ripple key={i} offset={i / 3} />
      ))}
    </>
  );
}

/** Onda que se abre en el agua de la fuente. */
function Ripple({ offset }: { offset: number }) {
  const mesh = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    const t = reducedMotion() ? offset : (clock.elapsedTime * 0.28 + offset) % 1;
    mesh.current!.scale.setScalar(0.35 + t * 1.2);
    (mesh.current!.material as MeshBasicMaterial).opacity = (1 - t) * 0.6;
  });
  return (
    <mesh ref={mesh} position={[0.4, 0.54, 1]} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[0.93, 1, 48]} />
      <meshBasicMaterial color="#d6f6ff" transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
