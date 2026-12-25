import { type Euler, MathUtils, type PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { TABLE } from '../../../games/pinball/table';
import { type PinballSpot, TABLE_POSE } from './layout';

/** Punto de la mesa, en pulgadas, llevado a coordenadas de la sala. */
export function tableToRoom(spot: PinballSpot, x: number, y: number, z: number): Vector3 {
  const { scale, height, depth, tilt } = TABLE_POSE;
  const point = new Vector3((x - TABLE.width / 2) * scale, z * scale, (TABLE.length / 2 - y) * scale);
  point.applyAxisAngle(new Vector3(1, 0, 0), tilt);
  return point.add(new Vector3(spot.position[0], spot.position[1] + height, spot.position[2] + depth));
}

export interface Insets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/**
 * Coloca la cámara lo más cerca posible de modo que todos los puntos queden dentro
 * de la zona libre de la ventana. Devuelve la posición; el giro ya viene dado.
 */
export function fitCamera(
  points: readonly Vector3[],
  rotation: Euler,
  camera: PerspectiveCamera,
  fov: number,
  viewport: { width: number; height: number },
  insets: Insets,
): Vector3 {
  const tangent = Math.tan(MathUtils.degToRad(fov) / 2);
  const turn = new Quaternion().setFromEuler(rotation);
  const right = new Vector3(1, 0, 0).applyQuaternion(turn);
  const up = new Vector3(0, 1, 0).applyQuaternion(turn);
  const ahead = new Vector3(0, 0, -1).applyQuaternion(turn);
  const seen = points.map((p) => [p.dot(right), p.dot(up), p.dot(ahead)] as const);

  const { width, height } = viewport;
  const unitX = (tangent * width) / height;
  const bounds = {
    x: [((insets.left / width) * 2 - 1) * unitX, (1 - (insets.right / width) * 2) * unitX],
    y: [((insets.bottom / height) * 2 - 1) * tangent, (1 - (insets.top / height) * 2) * tangent],
  } as const;
  /** Hueco que deja cada eje a una distancia dada; si es negativo, no cabe. */
  const slack = (axis: 0 | 1, [low, high]: readonly [number, number], at: number) => {
    let min = -Infinity;
    let max = Infinity;
    for (const point of seen) {
      const distance = point[2] - at;
      if (distance < camera.near) return null;
      min = Math.max(min, point[axis] - high * distance);
      max = Math.min(max, point[axis] - low * distance);
    }
    return { room: max - min, center: (max + min) / 2 };
  };

  const nearest = Math.min(...seen.map((point) => point[2]));
  let close = nearest - camera.near;
  let far = nearest - 12;
  for (let i = 0; i < 26; i++) {
    const at = (close + far) / 2;
    const x = slack(0, bounds.x, at);
    const y = slack(1, bounds.y, at);
    if (x && y && x.room >= 0 && y.room >= 0) far = at;
    else close = at;
  }
  const x = slack(0, bounds.x, far)!.center;
  const y = slack(1, bounds.y, far)!.center;
  return new Vector3().addScaledVector(right, x).addScaledVector(up, y).addScaledVector(ahead, far);
}
