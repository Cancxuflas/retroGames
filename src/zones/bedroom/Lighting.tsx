import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useRef } from 'react';
import {
  type DirectionalLight,
  type HemisphereLight,
  MathUtils,
  type MeshStandardMaterial,
  Object3D,
  type PointLight,
  type SpotLight,
} from 'three';
import { useDisposable } from '../../core/useDisposable';
import { BACK, CEILING_LAMP, LAMP, ROOM, WINDOW } from './layout';
import { useBedroom } from './store';
import { nightTexture } from './textures';

/**
 * Las luces nunca se montan ni desmontan, solo cambian de intensidad: quitarlas
 * obligaría a recompilar todos los materiales y daría un tirón al pulsar.
 */
export function Lighting() {
  const moon = useRef<DirectionalLight>(null);
  const ambient = useRef<HemisphereLight>(null);
  const ceiling = useRef<SpotLight>(null);
  const ceilingFill = useRef<PointLight>(null);
  const globe = useRef<MeshStandardMaterial>(null);
  const lampDown = useRef<PointLight>(null);
  const start = useBedroom.getState();
  const level = useRef({ ceiling: start.ceiling ? 1 : 0, lamp: start.lamp ? 1 : 0 });
  const sky = useDisposable(nightTexture, []);

  useLayoutEffect(() => {
    // Los focos apuntan a un objeto; estos no se mueven, así que basta con uno suelto.
    const floor = new Object3D();
    floor.position.set(CEILING_LAMP[0], 0, CEILING_LAMP[2]);
    floor.updateMatrixWorld();
    ceiling.current!.target = floor;
    const rug = new Object3D();
    rug.position.set(0.35, 0, 0.1);
    rug.updateMatrixWorld();
    moon.current!.target = rug;
  }, []);

  useFrame((_, delta) => {
    const lights = useBedroom.getState();
    const now = level.current;
    now.ceiling = MathUtils.damp(now.ceiling, lights.ceiling ? 1 : 0, 14, delta);
    now.lamp = MathUtils.damp(now.lamp, lights.lamp ? 1 : 0, 14, delta);
    ceiling.current!.intensity = now.ceiling * 11;
    ceilingFill.current!.intensity = now.ceiling * 8;
    globe.current!.emissiveIntensity = now.ceiling * 1.3;
    lampDown.current!.intensity = now.lamp * 5.5;
    // Lo que rebota en las paredes.
    ambient.current!.intensity = 0.5 + now.ceiling * 1.3 + now.lamp * 0.28;
  });

  const x = (WINDOW.left + WINDOW.right) / 2;
  return (
    <>
      <hemisphereLight ref={ambient} args={['#93a6e6', '#5a4a58', 0.4]} />
      <directionalLight
        ref={moon}
        position={[-1.6, 4.6, BACK - 3.4]}
        color="#8fb0ff"
        intensity={2.2}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-normalBias={0.02}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-camera-far={16}
      />
      {/* Techo que no se ve, pero impide que la luna entre por encima de las paredes. */}
      <mesh position={[0, ROOM.height + 0.06, 0]} castShadow>
        <boxGeometry args={[ROOM.width + 0.5, 0.05, ROOM.depth + 0.5]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>

      <spotLight
        ref={ceiling}
        position={[CEILING_LAMP[0], CEILING_LAMP[1] - 0.15, CEILING_LAMP[2]]}
        color="#ffe2b8"
        angle={1.35}
        penumbra={0.6}
        distance={9}
        decay={1.7}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-normalBias={0.03}
        shadow-camera-near={0.2}
      />
      <pointLight ref={ceilingFill} position={[...CEILING_LAMP]} color="#ffe2b8" distance={7} />
      <mesh position={[...CEILING_LAMP]}>
        <sphereGeometry args={[0.18, 32, 20]} />
        <meshStandardMaterial ref={globe} color="#f6ead4" emissive="#ffdca8" roughness={0.95} />
      </mesh>

      <pointLight
        ref={lampDown}
        position={[LAMP[0], LAMP[1] + 0.46, LAMP[2] + 0.02]}
        color="#ff9f4d"
        distance={6}
        decay={1.6}
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-normalBias={0.03}
        shadow-camera-near={0.12}
      />

      <mesh position={[x, 1.38, BACK - 0.42]}>
        <planeGeometry args={[3.2, 2]} />
        <meshBasicMaterial map={sky} toneMapped={false} />
      </mesh>
    </>
  );
}
