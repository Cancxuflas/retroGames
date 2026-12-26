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
import { BASE } from './layout';
import { useMap } from './store';

/** Vista de maqueta: un teleobjetivo lejano apenas deforma. */
const VIEW = { pitch: 0.68, yaw: 0.16, fov: 22 };
/** En vertical sobra alto: se mira más desde arriba y el mapa llena mejor la pantalla. */
const PORTRAIT_PITCH = 0.95;
const SECONDS = 1.5;

/** Delante de la puerta de una zona, mirando hacia dentro. */
const doorShot = ({ place }: Zone): Shot => ({
  look: new Vector3(place.at[0], place.level + 1.7, place.at[1]),
  yaw: place.facing,
  pitch: 0.06,
  distance: place.size[2] / 2 + 3.2,
  fov: 42,
});

/** Todo el centro comercial dentro de la parte libre de la ventana. */
function overviewShot(size: { width: number; height: number }, bottom: number): Shot {
  const portrait = size.width < size.height;
  // En vertical importa que los edificios se vean grandes: el borde del agua puede salirse.
  const edge = portrait ? BASE.map(([x, z]) => [x * 0.87, z * 0.87] as const) : BASE;
  const points = edge.map(([x, z]) => new Vector3(x, z > 0 ? -1.2 : 0, z));
  // Lo más alto del fondo: los tejados de la biblioteca y del cine.
  for (const { place } of ZONES) points.push(new Vector3(place.at[0], place.level + place.size[1] + 2.4, place.at[1]));
  const view = portrait ? { ...VIEW, pitch: PORTRAIT_PITCH } : VIEW;
  return frameShot(points, view, size, { top: Math.min(66, size.height * 0.14), bottom, left: 8, right: 8 });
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
