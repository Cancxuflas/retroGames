import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { CatmullRomCurve3, Color, type InstancedMesh, Object3D, Vector3 } from 'three';
import { build } from '../../core/Model';
import { reducedMotion } from '../../core/motion';
import { useDisposable } from '../../core/useDisposable';
import { STROLLS } from './layout';

const CLOTHES = ['#3e6fa8', '#e9745c', '#f2b54a', '#4f9a84', '#7a5fc0', '#fbf6ec', '#c9566b'];
const SKIN = ['#f0c3a0', '#c98d66', '#8a5a40'];
const PEOPLE = Array.from({ length: 14 }, (_, i) => ({
  stroll: i % STROLLS.length,
  start: (i * 0.618) % 1,
  /** Metros por segundo; el signo es el sentido. */
  speed: (0.42 + ((i * 7) % 5) * 0.05) * (i % 2 ? 1 : -1),
  /** Cada cual va por su lado del paseo. */
  side: i % 2 ? 0.2 : -0.2,
  size: 0.92 + ((i * 3) % 4) * 0.05,
}));

/** Gente que pasea entre las zonas y también cruza el puente hasta mi casa. */
export function People() {
  const paths = useMemo(
    () =>
      STROLLS.map((stroll) => {
        const curve = new CatmullRomCurve3(stroll.map(([x, y, z]) => new Vector3(x, y, z)), false, 'centripetal');
        return { curve, length: curve.getLength() };
      }),
    [],
  );
  const { body, head, shade } = useDisposable(
    () => ({
      body: build((m) => {
        m.cylinder(0.1, 0.34, [0, 0.27, 0], '#ffffff', 0.13, 12);
        for (const x of [-0.05, 0.05]) m.cylinder(0.045, 0.3, [x, 0, 0], '#8890a8', 0.05, 8);
      }),
      head: build((m) => m.ball(0.1, [0, 0.72, 0], '#ffffff')),
      // La sombra de la escena es fija: la suya va con ellos.
      shade: build((m) => m.cylinder(0.17, 0.004, [0, 0.07, 0], '#7a5b48', 0.17, 16)),
    }),
    [],
  );
  const bodies = useRef<InstancedMesh>(null);
  const heads = useRef<InstancedMesh>(null);
  const shades = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    PEOPLE.forEach((_, i) => {
      bodies.current!.setColorAt(i, new Color(CLOTHES[i % CLOTHES.length]!));
      heads.current!.setColorAt(i, new Color(SKIN[i % SKIN.length]!));
    });
  }, []);

  const pose = useMemo(() => ({ dummy: new Object3D(), at: new Vector3(), ahead: new Vector3() }), []);
  useFrame(({ clock }) => {
    const time = reducedMotion() ? 0 : clock.elapsedTime;
    const { dummy, at, ahead } = pose;
    PEOPLE.forEach(({ stroll, start, speed, side, size }, i) => {
      const { curve, length } = paths[stroll]!;
      // Ida y vuelta por el mismo camino.
      const lap = (((start * 2 + (time * speed) / length) % 2) + 2) % 2;
      const forward = lap < 1 === speed > 0 ? 1 : -1;
      const t = lap < 1 ? lap : 2 - lap;
      curve.getPointAt(t, at);
      curve.getTangentAt(t, ahead);
      const flat = Math.hypot(ahead.x, ahead.z);
      dummy.position.set(at.x + (ahead.z / flat) * side, at.y + 0.05, at.z - (ahead.x / flat) * side);
      dummy.rotation.y = Math.atan2(ahead.x * forward, ahead.z * forward);
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      shades.current!.setMatrixAt(i, dummy.matrix);
      dummy.position.y += Math.abs(Math.sin(time * 5 + i)) * 0.035;
      dummy.updateMatrix();
      bodies.current!.setMatrixAt(i, dummy.matrix);
      heads.current!.setMatrixAt(i, dummy.matrix);
    });
    for (const mesh of [bodies, heads, shades]) mesh.current!.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh ref={bodies} args={[body, undefined, PEOPLE.length]} frustumCulled={false}>
        <meshStandardMaterial vertexColors roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[head, undefined, PEOPLE.length]} frustumCulled={false}>
        <meshStandardMaterial vertexColors roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={shades} args={[shade, undefined, PEOPLE.length]} frustumCulled={false}>
        <meshBasicMaterial vertexColors transparent opacity={0.35} depthWrite={false} />
      </instancedMesh>
    </>
  );
}
