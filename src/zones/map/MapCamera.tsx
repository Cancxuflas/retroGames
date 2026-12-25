import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Euler, MathUtils, type PerspectiveCamera, Vector3 } from 'three';
import { fitCamera } from '../../core/fitCamera';
import { ease, reducedMotion } from '../../core/motion';
import { useStage } from '../../core/stage';
import { enterZone } from '../../core/travel';
import { useLens } from '../../core/useLens';
import { ZONES } from '../registry';
import type { Zone } from '../types';
import { FLOOR, WALL_HEIGHT } from './layout';
import { useMap } from './store';

/** Vista casi isométrica: un teleobjetivo lejano apenas deforma. */
const PITCH = 0.6;
/** En vertical sobra alto: se mira más desde arriba y el mapa llena mejor la pantalla. */
const PORTRAIT_PITCH = 0.85;
const YAW = 0.7;
const FOV = 22;
const DOOR_FOV = 42;
const SECONDS = 1.5;

/** Cámara descrita por el punto al que mira: al viajar nunca lo pierde de vista. */
interface Shot {
  look: Vector3;
  yaw: number;
  pitch: number;
  distance: number;
  fov: number;
}

/** Delante de la puerta de una zona, mirando hacia dentro. */
const doorShot = ({ place }: Zone): Shot => ({
  look: new Vector3(place.at[0], 1.7, place.at[1]),
  yaw: place.facing,
  pitch: 0.06,
  distance: place.size[2] / 2 + 3.2,
  fov: DOOR_FOV,
});

/** Todo el centro comercial dentro de la parte libre de la ventana. */
function overviewShot(size: { width: number; height: number }, bottom: number): Shot {
  const x = FLOOR.width / 2;
  const z = FLOOR.depth / 2;
  const points = [
    [-x, 0, z], [x, 0, -z], [-x, WALL_HEIGHT, -z], [-x, WALL_HEIGHT, z], [x, WALL_HEIGHT, -z],
    // La esquina más cercana está vacía: puede quedar tras la lista de zonas.
    [x * 0.86, 0, z * 0.86],
  ].map(([a, b, c]) => new Vector3(a, b, c));
  const insets = { top: Math.min(40, size.height * 0.06), bottom, left: 8, right: 8 };
  const pitch = size.width < size.height ? PORTRAIT_PITCH : PITCH;
  const rotation = new Euler(-pitch, YAW, 0, 'YXZ');
  const position = fitCamera(points, rotation, { near: 1 } as PerspectiveCamera, FOV, size, insets, 300);
  const ahead = new Vector3(0, 0, -1).applyEuler(rotation);
  const distance = position.y / -ahead.y;
  return { look: position.addScaledVector(ahead, distance), yaw: YAW, pitch, distance, fov: FOV };
}

export function MapCamera() {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const bottom = useMap((state) => state.bottom);
  const target = useMap((state) => state.target);
  useLens(1, 320);

  const overview = useMemo(() => overviewShot(size, bottom), [size, bottom]);
  // Al volver de una zona, la cámara se aleja desde su puerta.
  const from = useRef(ZONES.find(({ id }) => id === useStage.getState().from));
  const zone = target ? ZONES.find(({ id }) => id === target) : from.current;
  const door = useMemo(() => (zone ? doorShot(zone) : null), [zone]);
  const progress = useRef(from.current && !reducedMotion() ? 1 : 0);
  const sway = useRef({ x: 0, y: 0 });
  const look = useMemo(() => new Vector3(), []);

  useFrame(({ pointer }, delta) => {
    const still = reducedMotion();
    if (useStage.getState().status === 'ready' || target) {
      const step = still ? 1 : Math.min(delta, 0.05) / SECONDS;
      progress.current = MathUtils.clamp(progress.current + (target ? step : -step), 0, 1);
    }
    // El telón se cierra durante el último tramo del viaje.
    if (target && progress.current > 0.8) enterZone(target);
    const t = door ? ease(progress.current) : 0;
    const end = door ?? overview;
    const mix = (key: 'yaw' | 'pitch' | 'fov') => MathUtils.lerp(overview[key], end[key], t);

    sway.current.x = MathUtils.damp(sway.current.x, still ? 0 : pointer.x, 3, delta);
    sway.current.y = MathUtils.damp(sway.current.y, still ? 0 : pointer.y, 3, delta);
    const yaw = mix('yaw') + sway.current.x * 0.035 * (1 - t);
    const pitch = mix('pitch') - sway.current.y * 0.02 * (1 - t);
    // La distancia cambia en proporción para que el acercamiento se note uniforme.
    const distance = overview.distance * (end.distance / overview.distance) ** t;
    look.lerpVectors(overview.look, end.look, t);
    camera.position
      .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      .multiplyScalar(distance)
      .add(look);
    camera.lookAt(look);
    const fov = mix('fov');
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}
