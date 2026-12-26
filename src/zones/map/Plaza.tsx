import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { CatmullRomCurve3, type Mesh, type MeshBasicMaterial, Vector3 } from 'three';
import type { Model } from '../../core/Model';
import { reducedMotion } from '../../core/motion';
import { grow, type Point, ribbon } from '../../core/outline';
import { Solid } from '../../core/Solid';
import {
  BASE, BRIDGE, GARDENS, ISLE, LAND, POND, STAIRS, STEP_DEPTH, STEPS, TERRACE, TERRACE_HEIGHT, WALKS, WATER_LEVEL,
} from './layout';

const STONE = '#e6d3bd';
const PAVING = '#f1e2cf';
const CREAM = '#fbf1e3';
const GRASS = '#86ad5c';
const PATH = '#e58f6d';
const WOOD = '#c08a5c';

const ground = (m: Model) => {
  m.slab(BASE, 0.9, [0, WATER_LEVEL - 1, 0], '#cdb79f', undefined, 0.2);
  // Orilla clara bajo el agua, muro del muelle y pavimento.
  for (const shore of [LAND, ISLE]) m.slab(grow(shore, -0.02), 0.62, [0, WATER_LEVEL - 0.1, 0], '#bfa78d', undefined, 0.04);
  m.slab(LAND, 0.1, [0, -0.1, 0], STONE, undefined, 0.04);
  m.slab(grow(LAND, -0.35), 0.02, [0, 0, 0], PAVING, undefined, 0);
  m.slab(ISLE, 0.1, [0, -0.1, 0], STONE, undefined, 0.04);
  m.slab(grow(ISLE, -0.28), 0.14, [0, -0.06, 0], GRASS, undefined, 0.05);

  m.slab(TERRACE, TERRACE_HEIGHT - 0.12, [0, 0, 0], '#d9c3aa', undefined, 0.04);
  m.slab(grow(TERRACE, 0.12), 0.14, [0, TERRACE_HEIGHT - 0.14, 0], CREAM, undefined, 0.05);
  m.slab(grow(TERRACE, -0.3), 0.02, [0, TERRACE_HEIGHT, 0], PAVING, undefined, 0);

  // Plaza alrededor del estanque, en anillos.
  m.slab(grow(POND, 1.25), 0.02, [0, 0.015, 0], '#f8ecdb', undefined, 0);
  m.slab(grow(POND, 0.75), 0.02, [0, 0.025, 0], '#ecd8c0', undefined, 0);

  for (const walk of WALKS) {
    const points = new CatmullRomCurve3(walk.map(([x, y, z]) => new Vector3(x, y, z))).getPoints(36);
    const line = points.map(({ x, z }): Point => [x, z]);
    const y = walk[0]![1] + (walk === WALKS[0] ? 0.075 : 0.035);
    m.slab(ribbon(line, 0.95), 0.02, [0, y, 0], CREAM, undefined, 0);
    m.slab(ribbon(line, 0.66), 0.02, [0, y + 0.012, 0], PATH, undefined, 0);
  }
};

const works = (m: Model) => {
  for (const { at, turn } of STAIRS) {
    m.group([at[0], 0, at[1]], [0, turn, 0], (stair) => {
      for (let i = 0; i < STEPS; i++) {
        const height = (TERRACE_HEIGHT * (STEPS - i)) / (STEPS + 1);
        stair.box([1.9, height, STEP_DEPTH + 0.02], [0, 0, 0.1 + (i + 0.5) * STEP_DEPTH], i % 2 ? PATH : '#eb9f7f', undefined, 0.02);
      }
      for (const x of [-1.05, 1.05]) stair.box([0.18, 0.5, STEPS * STEP_DEPTH], [x, 0, 0.1 + (STEPS / 2) * STEP_DEPTH], CREAM);
    });
  }

  // Barandilla de la terraza, con el hueco de las escaleras.
  const edge = grow(TERRACE, -0.12);
  let travelled = 0;
  edge.forEach(([x, z], i) => {
    const [nx, nz] = edge[(i + 1) % edge.length]!;
    const length = Math.hypot(nx - x, nz - z);
    const turn = Math.atan2(nx - x, nz - z);
    const parts = Math.max(1, Math.round(length / 0.5));
    for (let part = 0; part < parts; part++) {
      const t = (part + 0.5) / parts;
      const px = x + (nx - x) * t;
      const pz = z + (nz - z) * t;
      if (STAIRS.some(({ at }) => Math.hypot(at[0] - px, at[1] - pz) < 1.15)) continue;
      m.box([0.05, 0.05, length / parts + 0.03], [px, TERRACE_HEIGHT + 0.55, pz], '#ffffff', [0, turn, 0], 0.015);
      travelled += length / parts;
      if (travelled < 0.5) continue;
      travelled = 0;
      m.box([0.05, 0.56, 0.05], [px, TERRACE_HEIGHT, pz], '#ffffff', [0, turn, 0], 0.01);
    }
  });

  // Puente de tablas entre el islote de casa y el muelle.
  const { from, to, rise } = BRIDGE;
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  m.group([from[0], 0, from[1]], [0, Math.atan2(to[0] - from[0], to[1] - from[1]), 0], (bridge) => {
    const planks = 18;
    const height = (t: number) => 0.04 + Math.sin(t * Math.PI) * rise;
    for (let i = 0; i < planks; i++) {
      const t = (i + 0.5) / planks;
      const slope = Math.atan2(height(t + 0.02) - height(t - 0.02), 0.04 * length);
      bridge.box([1.35, 0.09, length / planks - 0.02], [0, height(t), t * length], i % 2 ? WOOD : '#cd9a6b', [-slope, 0, 0], 0.02);
      for (const x of [-0.66, 0.66]) {
        bridge.box([0.07, 0.07, length / planks + 0.02], [x, height(t) + 0.58, t * length], CREAM, [-slope, 0, 0], 0.02);
        if (i % 3 === 1) bridge.box([0.08, 0.6, 0.08], [x, height(t), t * length], CREAM);
      }
    }
  });

  // Embarcadero de casa.
  m.box([0.95, 0.1, 2.6], [-13.4, -0.08, 8.5], WOOD, [0, -0.35, 0]);
  for (const [x, z] of [[-13.4, 9.5], [-12.6, 9.2]] as const) m.cylinder(0.08, 0.9, [x, -0.7, z], '#8f6545');

  // Estanque.
  m.slab(grow(POND, 0.22), 0.34, [0, 0, 0], CREAM, undefined, 0.09);
  m.cylinder(0.24, 0.95, [-1.3, 0.2, 3.2], CREAM, 0.15, 24);
  m.cylinder(0.2, 0.2, [-1.3, 1.1, 3.2], CREAM, 0.68, 32);
};
const worksGlow = (m: Model) => {
  m.slab(grow(POND, -0.03), 0.02, [0, 0.335, 0], '#3a9cc4', undefined, 0);
  m.cylinder(0.58, 0.03, [-1.3, 1.29, 3.2], '#64c0dc', 0.58, 32);
};

type Plant = 'round' | 'pine' | 'cypress' | 'bush';
/** Qué crece y dónde: x, altura del suelo, z y tamaño. */
const H = TERRACE_HEIGHT;
const PLANTS: readonly [Plant, number, number, number, number][] = [
  ['round', -14, 0, -1.8, 0.95], ['bush', -12.6, 0, -1.6, 0.8], ['bush', -11.4, 0, -1.5, 1], ['cypress', -10.4, 0, -1.5, 0.75],
  ['pine', -3.6, 0, 0, 0.8], ['bush', -3.5, 0, 0.75, 0.55],
  ['round', 4.6, 0, 3.5, 0.72], ['bush', 5.2, 0, 3.1, 0.55], ['bush', 4, 0, 4, 0.5],
  ['round', 14.4, 0, -0.9, 1], ['cypress', 14.5, 0, 0.5, 0.8], ['bush', 14.2, 0, 1.4, 1], ['pine', 14.6, 0, 2.2, 0.7],
  ['bush', 13.5, 0, 5.3, 0.8], ['round', 14.4, 0, 4.9, 0.7],
  ['pine', -1.4, H, -9.2, 1], ['cypress', 0.2, H, -9.4, 1.1], ['cypress', 1.1, H, -9.2, 0.9], ['round', 2.6, H, -9.2, 1.05],
  ['bush', 4, H, -8.7, 1], ['pine', 5.2, H, -9.5, 0.9], ['bush', -0.5, H, -8.4, 0.8],
  ['cypress', -12.7, H, -8.9, 1], ['cypress', -12.8, H, -7.8, 0.85], ['bush', -12.8, H, -6.7, 0.8], ['round', -12.9, H, -5.6, 0.7],
  ['pine', -13.5, 0.06, 4.1, 1.05], ['round', -13.3, 0.06, 6.6, 0.8], ['cypress', -9.2, 0.06, 2.7, 0.9], ['cypress', -8.5, 0.06, 3.3, 0.7],
  ['bush', -8.1, 0.06, 7.2, 0.6], ['bush', -11.8, 0.06, 7.9, 0.65], ['bush', -8, 0.06, 4.4, 0.6],
];
const GREENS = ['#6f9c4a', '#7fab52', '#5f8e4c'] as const;

const greenery = (m: Model) => {
  for (const { y, outline } of GARDENS) {
    m.slab(grow(outline, 0.12), 0.16, [0, y, 0], CREAM, undefined, 0.05);
    m.slab(outline, 0.2, [0, y, 0], GRASS, undefined, 0.05);
  }
  PLANTS.forEach(([plant, x, y, z, s], i) => {
    const green = GREENS[i % 3]!;
    const light = GREENS[(i + 1) % 3]!;
    // Cada planta girada a su manera, para que no se note que se repiten.
    m.group([x, y + 0.12, z], [0, i * 2.4, 0], (p) => {
      if (plant === 'bush') {
        p.ball(0.42 * s, [0, 0.26 * s, 0], green, 0.8);
        p.ball(0.3 * s, [0.36 * s, 0.2 * s, 0.1 * s], light, 0.85);
        p.ball(0.26 * s, [-0.28 * s, 0.18 * s, 0.24 * s], light, 0.85);
      } else if (plant === 'cypress') {
        p.cylinder(0.08 * s, 0.3 * s, [0, 0, 0], '#8a5f45');
        p.ball(0.42 * s, [0, 1.5 * s, 0], '#4d7d4f', 3.1);
      } else if (plant === 'pine') {
        p.cylinder(0.11 * s, 1.75 * s, [0, 0, 0], '#96694a', 0.07 * s, 12, [0, 0, 0.07]);
        p.ball(0.95 * s, [-0.1 * s, 1.95 * s, 0], green, 0.42);
        p.ball(0.62 * s, [0.42 * s, 2.15 * s, 0.2 * s], light, 0.5);
        p.ball(0.55 * s, [-0.5 * s, 2.18 * s, -0.15 * s], light, 0.5);
      } else {
        p.cylinder(0.12 * s, 1.1 * s, [0, 0, 0], '#96694a', 0.08 * s, 12);
        p.ball(0.72 * s, [0, 1.55 * s, 0], green, 0.92);
        p.ball(0.5 * s, [0.42 * s, 1.85 * s, 0.18 * s], light);
        p.ball(0.46 * s, [-0.36 * s, 1.95 * s, -0.14 * s], light);
        p.ball(0.4 * s, [0.05 * s, 1.35 * s, 0.5 * s], light);
      }
    });
  });
};

const LAMPS = [
  [-12.7, 7.3, 0.08], [-6.9, 4.7, 0.06], [-3.6, 6, 0], [1.4, 5.6, 0], [4.9, 2.2, 0], [6.9, 0.4, 0], [-1.7, 0.4, 0], [11.9, 1.4, 0],
  [-5, -4.3, H], [7.6, -4.4, H],
] as const;
/** Sombrillas junto al muelle: posición y color. */
const PARASOLS = [[6.9, 4.9, '#e9745c'], [8.6, 5.9, '#fdf6e8'], [10.6, 6, '#e9745c'], [11.9, 4.2, '#fdf6e8']] as const;
const BENCHES = [[-4, 3.3, 1.5], [1.7, 4.6, -1.9], [-1.4, 6, 3.1], [12.3, 0.2, -1.5], [-9.6, -4.6, 2.9]] as const;

const furniture = (m: Model) => {
  for (const [x, z, y] of LAMPS) {
    m.cylinder(0.12, 0.1, [x, y, z], '#4a4f73');
    m.cylinder(0.04, 1.75, [x, y, z], '#4a4f73');
  }
  for (const [x, z, color] of PARASOLS) {
    m.cylinder(0.035, 1.45, [x, 0, z], CREAM, 0.035, 10);
    m.cylinder(0.85, 0.34, [x, 1.3, z], color, 0.06, 10);
    m.cylinder(0.34, 0.05, [x, 0.55, z], WOOD, 0.34, 20);
    for (const turn of [0.4, 2.5, 4.6]) m.cylinder(0.14, 0.34, [x + Math.sin(turn) * 0.58, 0, z + Math.cos(turn) * 0.58], '#6d93ad', 0.16, 14);
  }
  for (const [x, z, turn] of BENCHES) {
    m.group([x, z === -4.6 ? H : 0, z], [0, turn, 0], (bench) => {
      bench.box([1.25, 0.09, 0.42], [0, 0.32, 0], WOOD);
      for (const side of [-0.45, 0.45]) bench.box([0.1, 0.32, 0.34], [side, 0, 0], CREAM);
    });
  }
};
const furnitureGlow = (m: Model) => {
  for (const [x, z, y] of LAMPS) m.ball(0.16, [x, y + 1.86, z], '#ffe2ad');
};

/** Todo lo que no se mueve y no es de ninguna zona. */
export function Plaza() {
  return (
    <>
      <Solid paint={ground} />
      <Solid paint={works} glow={worksGlow} />
      <Solid paint={greenery} />
      <Solid paint={furniture} glow={furnitureGlow} />
      {[0, 1, 2].map((i) => (
        <Ripple key={i} offset={i / 3} />
      ))}
    </>
  );
}

/** Onda que se abre en el agua del estanque. */
function Ripple({ offset }: { offset: number }) {
  const mesh = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    const t = reducedMotion() ? offset : (clock.elapsedTime * 0.28 + offset) % 1;
    mesh.current!.scale.setScalar(0.3 + t * 0.75);
    (mesh.current!.material as MeshBasicMaterial).opacity = (1 - t) * 0.6;
  });
  return (
    <mesh ref={mesh} position={[-1.3, 0.375, 3.2]} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[0.95, 1, 48]} />
      <meshBasicMaterial color="#e2f8ff" transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
