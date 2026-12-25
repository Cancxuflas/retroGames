import { Vector3 } from 'three';
import { TABLE } from '../../../games/pinball/table';
import { type MachineSpot, TABLE_POSE } from './layout';

/** Punto de la mesa, en pulgadas, llevado a coordenadas de la sala. */
export function tableToRoom(spot: MachineSpot, x: number, y: number, z: number): Vector3 {
  const { scale, height, depth, tilt } = TABLE_POSE;
  const point = new Vector3((x - TABLE.width / 2) * scale, z * scale, (TABLE.length / 2 - y) * scale);
  point.applyAxisAngle(new Vector3(1, 0, 0), tilt);
  return point.add(new Vector3(spot.position[0], spot.position[1] + height, spot.position[2] + depth));
}
