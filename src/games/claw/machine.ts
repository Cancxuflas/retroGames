import type { Solid } from '../../plushes/physics';

/** Medidas de la urna, en centímetros. El origen está en el centro del suelo; `z` mira al jugador. */
export const BOX = { x: 30, z: 27, height: 78 } as const;
/** Hueco de los premios, en la esquina izquierda de delante, con su murete. */
export const CHUTE = { right: -9, back: 6, wall: 15, thickness: 1 } as const;
/** Altura del raíl del que cuelga el cable. */
export const RAIL = 74;
/** Altura de la pinza recogida. */
export const HOME = 57;
/** Hasta dónde llega el carro: junto al cristal la pinza abierta no cabe. */
export const REACH = { x: 19.5, z: 16.5 } as const;
export const DROP = { x: (CHUTE.right - BOX.x) / 2, z: (CHUTE.back + BOX.z) / 2 } as const;

const DEEP = -60;
export const SOLIDS: readonly Solid[] = [
  [CHUTE.right, BOX.x, DEEP, 0, -BOX.z, BOX.z],
  [-BOX.x, CHUTE.right, DEEP, 0, -BOX.z, CHUTE.back],
  [CHUTE.right, CHUTE.right + CHUTE.thickness, DEEP, CHUTE.wall, CHUTE.back - CHUTE.thickness, BOX.z],
  [-BOX.x, CHUTE.right + CHUTE.thickness, DEEP, CHUTE.wall, CHUTE.back - CHUTE.thickness, CHUTE.back],
];

export const FINGERS = 3;
export const OPEN = 0.74;
/** Radio de la barra de los dedos y de la campana de la que salen. */
export const FINGER_RADIUS = 0.75;
export const HUB_RADIUS = 4;
/** Perfil de un dedo cerrado: distancia al eje y altura respecto a la campana. */
export const FINGER: readonly (readonly [number, number])[] = [
  [2.6, -0.5],
  [8.4, -5.4],
  [7.6, -11],
  [1.6, -14.4],
];

/** Hacia dónde sale cada dedo. Uno apunta al fondo, para no tapar la vista. */
export const fingerHeading = (i: number) => -Math.PI / 2 + (i / FINGERS) * Math.PI * 2;

/** Punto del perfil con el dedo abierto `angle` radianes. */
export function fingerPoint(joint: number, angle: number): [radius: number, y: number] {
  const [r0, y0] = FINGER[0]!;
  const [r, y] = FINGER[joint]!;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [r0 + (r - r0) * cos - (y - y0) * sin, y0 + (r - r0) * sin + (y - y0) * cos];
}
