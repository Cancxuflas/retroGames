import { CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector3 } from 'three';
import type { Model, Vec3 } from '../../../../core/Model';
import { BOX, CHUTE, FINGER, FINGER_RADIUS, RAIL } from '../../../../games/claw/machine';

// Todo en centímetros, con el origen en el centro del suelo de la urna.
const GROUND = -78;
const SIDE = 33;
/** Cara de delante y de detrás del mueble. */
export const FRONT = 31;
const TEAL = '#1fa9ba';
const DEEP = '#0f5f78';
const CREAM = '#fff0dc';
const PINK = '#ff5fa8';
const STEEL = '#d8dcec';

const block = (m: Model, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], [z0, z1]: readonly [number, number], color: string, round = 0.5) =>
  m.box([x1 - x0, y1 - y0, z1 - z0], [(x0 + x1) / 2, y0, (z0 + z1) / 2], color, undefined, round);

/** Hueco del cajón de los premios en el frontal. */
export const TRAY = { x: [-29, -11], y: [-66, -42] } as const;

/** Mueble por fuera: lo iluminan las luces de la sala. */
export function paintBody(m: Model) {
  const inner = CHUTE.right + CHUTE.thickness;
  block(m, [inner, SIDE], [GROUND + 4, -2], [-FRONT, FRONT], TEAL, 1.2);
  block(m, [-SIDE, inner], [GROUND + 4, -2], [-FRONT, CHUTE.back - 1], TEAL, 1.2);
  block(m, [-SIDE, -BOX.x], [GROUND + 4, -2], [CHUTE.back - 2, FRONT], TEAL, 1.2);
  block(m, [-SIDE, inner], [GROUND + 4, TRAY.y[0]], [CHUTE.back - 2, FRONT], TEAL, 1.2);
  block(m, [-SIDE, inner], [TRAY.y[1], -2], [BOX.z, FRONT], TEAL, 1.2);
  for (const [x0, x1] of [[-SIDE, TRAY.x[0]], [TRAY.x[1], inner]] as const) block(m, [x0, x1], [TRAY.y[0], TRAY.y[1]], [BOX.z, FRONT], TEAL);
  block(m, [-SIDE + 2, SIDE - 2], [GROUND, GROUND + 5], [-FRONT + 2, FRONT - 2], '#141021');
  // Montantes de la urna y techo
  for (const x of [-1, 1]) for (const z of [-1, 1]) block(m, [x * 31.5 - 1.5, x * 31.5 + 1.5], [-2, BOX.height + 2], [z * 29.5 - 1.5, z * 29.5 + 1.5], CREAM, 0.8);
  block(m, [-SIDE, SIDE], [BOX.height + 1, BOX.height + 26], [-FRONT, FRONT - 1], TEAL, 2);
  // Panel de mandos, con la tapa inclinada hacia el jugador.
  m.group([0, -13, FRONT + 6], [0.2, 0, 0], (panel) => {
    panel.box([62, 9, 15], [0, -3, 0], DEEP, undefined, 2);
    panel.box([58, 0.8, 11.5], [0, 5.8, 0], CREAM, undefined, 0.4);
    panel.cylinder(3.4, 1, [-9, 6.4, 0], '#141021', 2.8);
    panel.cylinder(3.6, 1.2, [14, 6.4, 0], STEEL, 3.2);
    panel.cylinder(1.9, 0.9, [23, 6.4, 0], STEEL, 1.6);
  });
  // Monedero
  m.box([11, 16, 1], [25, -42, FRONT], '#2a2438', undefined, 0.5);
  m.box([4.5, 5, 1.2], [25, -34, FRONT + 0.4], '#ffb43d', undefined, 0.6);
  m.box([5, 5, 0.8], [25, -40.5, FRONT + 0.4], '#0c0914', undefined, 0.6);
}

/** Cromados y tornillería. */
export function paintChrome(m: Model) {
  const [x0, x1] = TRAY.x;
  const [y0, y1] = TRAY.y;
  const z = FRONT + 0.2;
  block(m, [x0 - 1.2, x1 + 1.2], [y1, y1 + 1.2], [z - 0.6, z + 0.8], STEEL);
  block(m, [x0 - 1.2, x1 + 1.2], [y0 - 1.2, y0], [z - 0.6, z + 1.8], STEEL);
  for (const x of [x0 - 1.2, x1]) block(m, [x, x + 1.2], [y0, y1], [z - 0.6, z + 0.8], STEEL);
  m.box([0.5, 3.4, 0.5], [25, -33.2, FRONT + 1.4], STEEL, undefined, 0.2);
  // Marcos de los cristales
  for (const y of [-2, BOX.height]) {
    block(m, [-SIDE, SIDE], [y, y + 1.4], [29.4, 31.2], STEEL);
    for (const x of [-31.8, 31.8]) block(m, [x - 0.9, x + 0.9], [y, y + 1.4], [-30, 30], STEEL);
  }
  // Raíles por los que corre el puente
  for (const x of [-27.5, 27.5]) m.add(new CylinderGeometry(0.8, 0.8, 54, 14), STEEL, [x, RAIL + 2, 0], [Math.PI / 2, 0, 0]);
  // Remate del murete
  const { right, back, wall } = CHUTE;
  block(m, [right, right + 1.2], [wall - 0.4, wall + 0.6], [back - 1, BOX.z], STEEL, 0.3);
  block(m, [-BOX.x, right + 1.2], [wall - 0.4, wall + 0.6], [back - 1.2, back], STEEL, 0.3);
}

/** Lo que recibe la luz de los tubos: suelo, techo y pozo. */
export function paintInside(m: Model) {
  const { right, back } = CHUTE;
  block(m, [right, BOX.x], [-2, 0], [-BOX.z, BOX.z], '#9078cf', 0.1);
  block(m, [-BOX.x, right], [-2, 0], [-BOX.z, back], '#9078cf', 0.1);
  block(m, [-BOX.x, BOX.x], [BOX.height, BOX.height + 1], [-BOX.z, BOX.z], '#efe6ff', 0.1);
  // Forro del pozo y rampa que saca el premio hacia fuera.
  block(m, [-BOX.x, right], [-66, -2], [back - 0.8, back - 0.2], '#4a3a78', 0.1);
  block(m, [-BOX.x, -BOX.x + 0.4], [-66, -2], [back, BOX.z], '#4a3a78', 0.1);
  block(m, [right - 0.4, right], [-66, -2], [back, BOX.z], '#4a3a78', 0.1);
  m.box([21, 0.8, 24], [(right - BOX.x) / 2, -66, 18], '#6b57a6', [0.12, 0, 0], 0.1);
}

const glow = (color: string, power = 1.6) => new Color(color).multiplyScalar(power);
const tube = (m: Model, at: Vec3, length: number, color: Color, turn?: Vec3) => m.add(new CapsuleGeometry(0.7, length, 4, 10), color, at, turn);

/** Tubos de los montantes: el color lo pone el material. */
export function paintTubes(m: Model) {
  const white = new Color('#ffffff');
  for (const x of [-31.5, 31.5]) tube(m, [x, BOX.height / 2, 31.3], BOX.height - 8, white);
  for (const y of [BOX.height + 3.4, BOX.height + 24.6]) tube(m, [0, y, FRONT], 60, white, [0, 0, Math.PI / 2]);
  tube(m, [0, -21, FRONT + 0.6], 58, white, [0, 0, Math.PI / 2]);
}
/** Fluorescentes del interior. */
export function paintLamps(m: Model) {
  for (const z of [24.5, -24.5]) tube(m, [0, BOX.height - 1.4, z], 50, glow('#fff4ff', 1.35), [0, 0, Math.PI / 2]);
}

/** Puente que recorre los raíles, con el origen a la altura del cable. */
export function paintBridge(m: Model) {
  for (const z of [-2.6, 2.6]) m.add(new CylinderGeometry(0.7, 0.7, 55, 12), STEEL, [0, 1.4, z], [0, 0, Math.PI / 2]);
  for (const x of [-27.5, 27.5]) m.box([3.4, 3, 9], [x, 0.4, 0], '#3a3454', undefined, 0.5);
}
export function paintTrolley(m: Model) {
  m.box([8, 4, 8.4], [0, -1.2, 0], '#3a3454', undefined, 0.8);
  m.box([4.4, 2.2, 8.8], [0, -0.2, 0], PINK, undefined, 0.4);
  m.cylinder(1.5, 1.4, [0, -2.4, 0], STEEL);
}

/** Campana de la que salen los dedos. */
export function paintHub(m: Model) {
  m.add(new SphereGeometry(4, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), STEEL, [0, 0, 0]);
  m.cylinder(4, 1.4, [0, 0, 0], STEEL);
  m.cylinder(3.7, 5, [0, 1.4, 0], PINK, 3.3);
  m.add(new TorusGeometry(3.55, 0.3, 8, 32), STEEL, [0, 4, 0], [Math.PI / 2, 0, 0]);
  m.cylinder(3.3, 1.6, [0, 6.4, 0], STEEL, 1.4);
  m.cylinder(0.9, 1.6, [0, 8, 0], STEEL);
}

/** Un dedo cerrado, con el origen en su bisagra y hacia +x. */
export function paintFinger(m: Model) {
  const [r0, y0] = FINGER[0]!;
  const points = FINGER.map(([r, y]) => new Vector3(r - r0, y - y0, 0));
  const curve = new CatmullRomCurve3(points, false, 'catmullrom', 0.35);
  m.add(new TubeGeometry(curve, 26, FINGER_RADIUS * 0.8, 10), STEEL);
  m.add(new CylinderGeometry(0.9, 0.9, 2.4, 14), '#3a3454', [0, 0, 0], [Math.PI / 2, 0, 0]);
  // Goma de la punta
  const tip = points.at(-1)!;
  const before = points.at(-2)!;
  const lean = Math.atan2(tip.y - before.y, tip.x - before.x) - Math.PI / 2;
  m.add(new CapsuleGeometry(FINGER_RADIUS * 1.15, 2.2, 6, 12), PINK, [tip.x + 0.9, tip.y + 0.5, 0], [0, 0, lean]);
}

/** Cable rizado de un centímetro de alto: se estira hasta donde haga falta. */
export function paintCable(m: Model) {
  const turns = 15;
  const points = Array.from({ length: turns * 10 + 1 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    return new Vector3(Math.cos(a) * 0.85, i / (turns * 10), Math.sin(a) * 0.85);
  });
  m.add(new TubeGeometry(new CatmullRomCurve3(points), turns * 12, 0.24, 5), '#2c2740');
  m.add(new CylinderGeometry(0.22, 0.22, 1, 8), STEEL, [0, 0.5, 0]);
}

export function paintStick(m: Model) {
  m.cylinder(0.8, 7, [0, 0, 0], STEEL, 0.65);
  m.ball(2.2, [0, 8, 0], '#e8304a');
}
