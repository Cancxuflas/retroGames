/**
 * Una pose son once ángulos en grados. En brazos y piernas, 0 apunta al suelo,
 * 90 hacia delante y 180 hacia arriba, así que sirven igual mirando a ambos lados.
 */
export interface Pose {
  lean: number;
  head: number;
  /** Giro del cuerpo entero: se usa en caídas. */
  spin: number;
  frontArm: readonly [number, number];
  backArm: readonly [number, number];
  frontLeg: readonly [number, number];
  backLeg: readonly [number, number];
}

const pose = (
  lean: number,
  head: number,
  spin: number,
  frontArm: Pose['frontArm'],
  backArm: Pose['backArm'],
  frontLeg: Pose['frontLeg'],
  backLeg: Pose['backLeg'],
): Pose => ({ lean, head, spin, frontArm, backArm, frontLeg, backLeg });

export const POSES = {
  idle: pose(8, 0, 0, [38, 118], [8, 128], [30, -4], [-20, -40]),
  crouch: pose(20, -8, 0, [40, 124], [14, 134], [86, -12], [38, -74]),
  jump: pose(12, 0, 0, [30, 100], [-20, 80], [74, -24], [22, -66]),
  guard: pose(-6, 6, 0, [62, 164], [48, 158], [34, 0], [-18, -42]),
  crouchGuard: pose(14, 0, 0, [66, 166], [52, 160], [86, -12], [38, -74]),

  punchWind: pose(2, 0, 0, [-24, 96], [20, 130], [26, -8], [-22, -42]),
  punch: pose(16, -4, 0, [90, 92], [-6, 112], [36, 0], [-28, -44]),
  heavyWind: pose(-10, 4, 0, [46, 120], [-52, 60], [22, -12], [-24, -46]),
  heavy: pose(30, -14, 0, [6, 104], [93, 91], [44, 2], [-40, -44]),
  kickWind: pose(-8, 4, 0, [30, 110], [-10, 90], [92, -10], [-8, -20]),
  kick: pose(-28, 18, 0, [20, 88], [-34, 40], [97, 94], [-6, -10]),
  crouchPunch: pose(26, -14, 0, [88, 92], [4, 118], [86, -12], [38, -74]),
  sweepWind: pose(22, -8, 0, [20, 100], [-20, 40], [80, -40], [44, -76]),
  sweep: pose(-16, 14, 0, [30, 96], [-50, -40], [80, 82], [62, -82]),
  airPunch: pose(30, -10, 0, [58, 62], [-20, 80], [62, -40], [10, -70]),
  airKick: pose(-8, 6, 0, [10, 90], [-40, 40], [64, 60], [40, -60]),
  grab: pose(24, -8, 0, [84, 100], [78, 98], [40, 0], [-28, -44]),
  toss: pose(-20, 10, 0, [150, 170], [140, 165], [26, -8], [-26, -40]),
  shotWind: pose(-6, 0, 0, [-30, 50], [-44, 40], [40, -6], [-26, -52]),
  shot: pose(28, -16, 0, [84, 92], [92, 88], [56, -2], [-42, -52]),
  risingWind: pose(26, -10, 0, [10, 60], [0, 110], [80, -14], [30, -76]),
  rising: pose(-10, -12, 0, [172, 178], [-30, 40], [70, -36], [-12, -30]),
  rush: pose(-44, 34, 0, [10, 80], [-60, -20], [94, 92], [58, -58]),

  hitHigh: pose(-26, -22, 0, [40, 70], [-50, -10], [24, -10], [-20, -46]),
  hitLow: pose(40, 24, 0, [50, 90], [20, 60], [34, -14], [-16, -50]),
  falling: pose(-24, -20, -58, [60, 80], [120, 140], [50, 10], [20, -10]),
  lying: pose(-2, -4, -88, [20, 8], [-150, -160], [8, 4], [-4, -8]),
  dizzy: pose(18, 26, 0, [8, 20], [-6, 6], [22, -8], [-16, -34]),
  win: pose(-4, -6, 0, [170, 178], [-34, 60], [14, 4], [-14, -12]),
} satisfies Record<string, Pose>;

export type PoseName = keyof typeof POSES;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixPair = (
  a: readonly [number, number],
  b: readonly [number, number],
  t: number,
): [number, number] => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

export function blend(a: Pose, b: Pose, t: number): Pose {
  return {
    lean: mix(a.lean, b.lean, t),
    head: mix(a.head, b.head, t),
    spin: mix(a.spin, b.spin, t),
    frontArm: mixPair(a.frontArm, b.frontArm, t),
    backArm: mixPair(a.backArm, b.backArm, t),
    frontLeg: mixPair(a.frontLeg, b.frontLeg, t),
    backLeg: mixPair(a.backLeg, b.backLeg, t),
  };
}
