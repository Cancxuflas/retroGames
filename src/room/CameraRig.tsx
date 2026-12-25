import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { MathUtils, type PerspectiveCamera, Vector3 } from 'three';
import { useArcade } from '../store';
import { CABINET_SCALE, CABINETS } from './layout';

const HOME_TARGET = new Vector3(0, 1.35, -1.6);
const SCREEN_HEIGHT = 1.25 * CABINET_SCALE;
const APPROACH_SECONDS = 1.25;

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** Lleva la cámara de la entrada a la máquina elegida y de vuelta. */
export function CameraRig() {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const aspect = useThree((state) => state.size.width / state.size.height);
  const progress = useRef(0);
  const sway = useRef({ x: 0, y: 0 });
  const lastGame = useRef<string | null>(null);

  // En vertical se abre el ángulo para que quepan las máquinas de ambos lados.
  useEffect(() => {
    const horizontal = MathUtils.degToRad(66);
    const fitted = 2 * Math.atan(Math.tan(horizontal / 2) / aspect);
    camera.fov = MathUtils.clamp(MathUtils.radToDeg(fitted), 42, 78);
    camera.updateProjectionMatrix();
  }, [camera, aspect]);

  const vectors = useMemo(
    () => ({ home: new Vector3(), near: new Vector3(), screen: new Vector3(), look: new Vector3() }),
    [],
  );

  useFrame((state, delta) => {
    const { view, gameId, arrive } = useArcade.getState();
    if (gameId) lastGame.current = gameId;
    const spot = CABINETS.find((cabinet) => cabinet.game === lastGame.current);
    const still = reducedMotion();

    const direction = view === 'room' ? -1 : 1;
    const change = still ? 1 : Math.min(delta, 0.1) / APPROACH_SECONDS;
    progress.current = MathUtils.clamp(progress.current + direction * change, 0, 1);
    if (view === 'approach' && progress.current === 1) arrive();
    const t = ease(progress.current);

    sway.current.x = MathUtils.damp(sway.current.x, still ? 0 : state.pointer.x, 3, delta);
    sway.current.y = MathUtils.damp(sway.current.y, still ? 0 : state.pointer.y, 3, delta);
    const { home, near, screen, look } = vectors;
    home.set(sway.current.x * 0.45, 1.75 + sway.current.y * 0.15, aspect < 1 ? 6.8 : 5.4);
    look.copy(HOME_TARGET);
    look.x += sway.current.x * 0.5;

    if (spot) {
      const [x, , z] = spot.position;
      const facing = [Math.sin(spot.rotation), Math.cos(spot.rotation)] as const;
      screen.set(x + facing[0] * 0.15, SCREEN_HEIGHT, z + facing[1] * 0.15);
      near.set(x + facing[0] * 1.05, SCREEN_HEIGHT + 0.22, z + facing[1] * 1.05);
      home.lerp(near, t);
      look.lerp(screen, t);
    }
    camera.position.copy(home);
    camera.lookAt(look);
  });

  return null;
}
