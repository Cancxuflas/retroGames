import { Vector3 } from 'three';
import type { Shot } from '../../../core/shot';
import { COMPUTER } from '../layout';

/** Cristal del monitor, en metros. */
export const SCREEN = {
  width: 0.87,
  height: 0.48,
  center: [COMPUTER[0], COMPUTER[1] + 0.43, COMPUTER[2] + 0.0285],
} as const;

interface Size {
  width: number;
  height: number;
}

export interface Rect extends Size {
  left: number;
  top: number;
}

/** Dónde cae el cristal en la ventana: enmarcado por el monitor o, si no hay sitio, a pantalla completa. */
export function screenRect({ width, height }: Size): Rect & { framed: boolean } {
  if (width < 900 || height < 560) return { left: 0, top: 0, width, height, framed: false };
  const aspect = SCREEN.width / SCREEN.height;
  const tall = Math.min(height * 0.86, (width * 0.94) / aspect);
  const wide = tall * aspect;
  return { left: (width - wide) / 2, top: (height - tall) * 0.42, width: wide, height: tall, framed: true };
}

/** Encuadre de frente en el que el cristal 3D coincide con `screenRect`. */
export function screenShot(size: Size, fov: number): Shot {
  const rect = screenRect(size);
  // A pantalla completa, el cristal tiene que cubrir la ventana entera.
  const tall = Math.max(rect.height, (rect.width * SCREEN.height) / SCREEN.width);
  const metres = SCREEN.height / tall;
  const [x, y, z] = SCREEN.center;
  const offset = rect.top + rect.height / 2 - size.height / 2;
  return {
    look: new Vector3(x, y + offset * metres, z),
    yaw: 0,
    pitch: 0,
    distance: (size.height * metres) / (2 * Math.tan((fov * Math.PI) / 360)),
    fov,
  };
}
