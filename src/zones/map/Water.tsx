import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { type Group, MeshStandardMaterial } from 'three';
import { build, type Model } from '../../core/Model';
import { reducedMotion } from '../../core/motion';
import { contains, grow, type Point } from '../../core/outline';
import { Solid } from '../../core/Solid';
import { useDisposable } from '../../core/useDisposable';
import { BASE, ISLE, LAND, WATER_LEVEL } from './layout';

/** Mar de la maqueta: luz y sombra normales, más los reflejos que dibuja el sombreador. */
export function Water() {
  const time = useMemo(() => ({ value: 0 }), []);
  const { surface, material } = useDisposable(() => {
    const surface = build((m) => {
      m.slab(grow(BASE, -0.12), 0.12, [0, WATER_LEVEL - 0.12, 0], '#2f8fbe', undefined, 0.04);
      for (const shore of [LAND, ISLE]) {
        // Donde la tierra llega al borde de la maqueta no hay orilla.
        const shallows = grow(shore, 0.32).map((point, i) => (contains(BASE, point) ? point : shore[i]!));
        m.slab(shallows, 0.012, [0, WATER_LEVEL, 0], '#66bcd4', undefined, 0);
      }
    });
    const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.35 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.time = time;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vSea;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSea = position.xz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vSea;\nuniform float time;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec2 p = vSea * 1.7;
          for (float i = 1.0; i < 4.0; i++) {
            p += vec2(sin(p.y * 1.3 + time * 0.5 + i), cos(p.x * 1.1 - time * 0.4 + i * 2.0)) * 0.55;
          }
          float line = 1.0 - abs(sin(p.x) + cos(p.y)) * 0.5;
          diffuseColor.rgb += vec3(0.16, 0.24, 0.26) * smoothstep(0.86, 1.0, line);`,
        );
    };
    return { surface, material };
  }, [time]);
  useFrame(({ clock }) => {
    if (!reducedMotion()) time.value = clock.elapsedTime;
  });
  return <mesh geometry={surface} material={material} receiveShadow />;
}

const HULL: Point[] = [[0, 1.5], [0.32, 0.95], [0.46, 0.2], [0.42, -0.9], [-0.42, -0.9], [-0.46, 0.2], [-0.32, 0.95]];
/** Vela: alzado con la altura hacia abajo, como en los hastiales. */
const sail = (reach: number, height: number): Point[] => [[0, 0], [reach, 0], [reach * 0.18, -height * 0.75], [0, -height]];

const sailboat = (m: Model) => {
  m.slab(HULL, 0.42, [0, -0.12, 0], '#c98f5e', undefined, 0.1);
  m.slab(grow(HULL, -0.08), 0.05, [0, 0.29, 0], '#f1dcc0', undefined, 0.02);
  m.box([0.5, 0.2, 0.7], [0, 0.3, -0.25], '#fbf1e3', undefined, 0.08);
  m.cylinder(0.03, 2.6, [0, 0.3, 0.2], '#8f6545');
  m.group([0, 0.62, 0.14], [0, Math.PI / 2 + 0.25, 0], (mast) => {
    mast.slab(sail(1.05, 2.1), 0.03, [0, 0, 0], '#ffffff', [Math.PI / 2, 0, 0], 0);
  });
  m.group([0, 0.62, 0.28], [0, -Math.PI / 2 + 0.25, 0], (mast) => {
    mast.slab(sail(0.95, 1.7), 0.03, [0, 0, 0], '#f7c9b4', [Math.PI / 2, 0, 0], 0);
  });
};
const motorboat = (m: Model) => {
  m.slab(HULL, 0.46, [0, -0.12, 0], '#fdfaf4', undefined, 0.12);
  m.slab(grow(HULL, 0.02), 0.08, [0, 0.12, 0], '#e9745c', undefined, 0.02);
  m.box([0.56, 0.3, 0.85], [0, 0.32, -0.1], '#3d5f7d', undefined, 0.1);
  m.box([0.64, 0.08, 0.98], [0, 0.6, -0.14], '#fdfaf4', undefined, 0.04);
};

const BOATS = [
  { paint: sailboat, at: [-3.6, 8.4], turn: 1.35, scale: 1.05 },
  { paint: motorboat, at: [2.4, 8.3], turn: -1.7, scale: 1 },
  { paint: sailboat, at: [9.6, 8.9], turn: 1.75, scale: 0.9 },
  { paint: motorboat, at: [-6.2, 2.7], turn: 0.5, scale: 0.68 },
] as const;

export function Boats() {
  const boats = useRef<(Group | null)[]>([]);
  useFrame(({ clock }) => {
    if (reducedMotion()) return;
    boats.current.forEach((boat, i) => {
      if (!boat) return;
      const t = clock.elapsedTime * 0.9 + i * 2.1;
      boat.position.y = WATER_LEVEL + 0.02 + Math.sin(t) * 0.035;
      boat.rotation.z = Math.sin(t * 0.8) * 0.045;
      boat.rotation.x = Math.cos(t * 0.6) * 0.025;
    });
  });
  return BOATS.map(({ paint, at, turn, scale }, i) => (
    <group key={i} position={[at[0], 0, at[1]]} rotation-y={turn} scale={scale}>
      <group ref={(group) => void (boats.current[i] = group)} position-y={WATER_LEVEL + 0.02}>
        <Solid paint={paint} />
      </group>
    </group>
  ));
}
