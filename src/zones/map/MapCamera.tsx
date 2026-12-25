import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { MathUtils, type PerspectiveCamera, Vector3 } from 'three';
import { ease, reducedMotion } from '../../core/motion';
import { frameShot, placeCamera, type Shot } from '../../core/shot';
import { useStage } from '../../core/stage';
import { enterZone } from '../../core/travel';
import { useLens } from '../../core/useLens';
import { useSway } from '../../core/useSway';
import { ZONES } from '../registry';
import type { Zone } from '../types';
import { FLOOR, WALL_HEIGHT } from './layout';
import { useMap } from './store';

/** Vista casi isométrica: un teleobjetivo lejano apenas deforma. */
const VIEW = { pitch: 0.6, yaw: 0.7, fov: 22 };
/** En vertical sobra alto: se mira más desde arriba y el mapa llena mejor la pantalla. */
const PORTRAIT_PITCH = 0.85;
const SECONDS = 1.5;

/** Delante de la puerta de una zona, mirando hacia dentro. */
const doorShot = ({ place }: Zone): Shot => ({
  look: new Vector3(place.at[0], 1.7, place.at[1]),
  yaw: place.facing,
  pitch: 0.06,
  distance: place.size[2] / 2 + 3.2,
  fov: 42,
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
  const view = size.width < size.height ? { ...VIEW, pitch: PORTRAIT_PITCH } : VIEW;
  return frameShot(points, view, size, { top: Math.min(40, size.height * 0.06), bottom, left: 8, right: 8 });
}

export function MapCamera() {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const bottom = useStage((state) => state.bottom);
  const target = useMap((state) => state.target);
  const sway = useSway();
  useLens(1, 320);

  const overview = useMemo(() => overviewShot(size, bottom), [size, bottom]);
  // Al volver de una zona, la cámara se aleja desde su puerta.
  const from = useRef(ZONES.find(({ id }) => id === useStage.getState().from));
  const zone = target ? ZONES.find(({ id }) => id === target) : from.current;
  const door = useMemo(() => (zone ? doorShot(zone) : null), [zone]);
  const progress = useRef(from.current && !reducedMotion() ? 1 : 0);

  useFrame((_, delta) => {
    if (useStage.getState().status === 'ready' || target) {
      const step = reducedMotion() ? 1 : Math.min(delta, 0.05) / SECONDS;
      progress.current = MathUtils.clamp(progress.current + (target ? step : -step), 0, 1);
    }
    // El telón se cierra durante el último tramo del viaje.
    if (target && progress.current > 0.8) enterZone(target);
    const t = door ? ease(progress.current) : 0;
    const { x, y } = sway.current;
    placeCamera(camera, overview, door ?? overview, t, {
      yaw: x * 0.035 * (1 - t),
      pitch: -y * 0.02 * (1 - t),
    });
  });
  return null;
}
