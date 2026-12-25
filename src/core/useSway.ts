import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { MathUtils } from 'three';
import { reducedMotion } from './motion';

/** Posición del ratón suavizada, de -1 a 1: da un poco de vida a las vistas fijas. */
export function useSway() {
  const sway = useRef({ x: 0, y: 0 });
  useFrame(({ pointer }, delta) => {
    const still = reducedMotion();
    sway.current.x = MathUtils.damp(sway.current.x, still ? 0 : pointer.x, 3, delta);
    sway.current.y = MathUtils.damp(sway.current.y, still ? 0 : pointer.y, 3, delta);
  });
  return sway;
}
