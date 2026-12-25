import { add, cross, dot, length, mix, scale, sub, unit, type V } from '../../../core/vec';

/**
 * Postura descrita como la de un títere: dónde van la cadera, el pecho, la cabeza y
 * las patas. Codos, rodillas y lomo se deducen, así que mezclar dos posturas siempre
 * da otra válida. El gato mira hacia +z y pisa en y = 0; medidas en metros.
 */
export interface Pose {
  pelvis: V;
  chest: V;
  /** Hacia dónde se arquea el lomo cuando cadera y pecho se acercan. */
  arch: V;
  head: V;
  /** Giro, cabeceo (positivo mira hacia abajo) e inclinación de la cabeza. */
  face: V;
  /** Patas: delanteras izquierda y derecha, traseras izquierda y derecha. */
  frontLeft: V;
  frontRight: V;
  backLeft: V;
  backRight: V;
  /** 0: el talón trasero va en alto, como al andar; 1: apoyado, como al sentarse. */
  heel: [number];
  /** Cola: elevación, curvatura vertical, giro y curvatura lateral, por tramo. */
  tail: [number, number, number, number];
}

export const TAIL_JOINTS = 7;
const TAIL_LENGTH = 0.05;
const SPINE = 0.1315;
const FRONT = [0.09, 0.086] as const;
const BACK = [0.098, 0.115] as const;
const TOE_Y = 0.018;

const pair = (x: number, y: number, z: number): [V, V] => [[x, y, z], [-x, y, z]];
const paws = (front: [V, V], back: [V, V]) => ({
  frontLeft: front[0],
  frontRight: front[1],
  backLeft: back[0],
  backRight: back[1],
});

export const STAND: Pose = {
  pelvis: [0, 0.235, -0.155],
  chest: [0, 0.232, 0.105],
  arch: [0, 1, 0],
  head: [0, 0.345, 0.225],
  face: [0, 0.05, 0],
  ...paws(pair(0.047, TOE_Y, 0.125), pair(0.052, TOE_Y, -0.17)),
  heel: [0],
  tail: [-0.35, 0.12, 0, 0],
};

const SIT: Pose = {
  pelvis: [0, 0.082, -0.1],
  chest: [0, 0.22, 0.03],
  arch: [0, 0.45, -1],
  head: [0, 0.355, 0.085],
  face: [0, 0.04, 0],
  ...paws(pair(0.034, TOE_Y, 0.066), pair(0.082, TOE_Y, 0.03)),
  heel: [1],
  tail: [-0.45, 0.08, 1.1, 0.42],
};

const LOAF: Pose = {
  pelvis: [0, 0.074, -0.125],
  chest: [0, 0.088, 0.09],
  arch: [0, 1, -0.1],
  head: [0, 0.2, 0.17],
  face: [0, 0.06, 0],
  ...paws(pair(0.032, TOE_Y, 0.135), pair(0.074, TOE_Y, -0.02)),
  heel: [1],
  tail: [-0.5, 0.08, 1.25, 0.42],
};

/** Hecho un ovillo: el lomo se curva de lado y la cola rodea hasta la cara. */
const CURL: Pose = {
  pelvis: [-0.02, 0.066, -0.085],
  chest: [-0.02, 0.068, 0.085],
  arch: [1, 0.06, 0],
  head: [-0.105, 0.07, 0.11],
  face: [-1.75, 0.35, 0.25],
  frontLeft: [-0.09, 0.022, 0.03],
  frontRight: [-0.13, 0.02, 0.05],
  backLeft: [-0.11, 0.022, -0.045],
  backRight: [-0.15, 0.02, -0.02],
  heel: [1],
  tail: [-0.3, 0.05, 0.75, 0.36],
};

const STRETCH: Pose = {
  ...STAND,
  pelvis: [0, 0.25, -0.14],
  chest: [0, 0.112, 0.095],
  arch: [0, -1, 0],
  head: [0, 0.2, 0.2],
  face: [0, -0.3, 0],
  ...paws(pair(0.052, TOE_Y, 0.25), pair(0.055, TOE_Y, -0.17)),
  tail: [0.75, 0.12, 0, 0],
};

const CROUCH: Pose = {
  ...STAND,
  pelvis: [0, 0.155, -0.13],
  chest: [0, 0.145, 0.095],
  head: [0, 0.25, 0.2],
  face: [0, -0.35, 0],
  heel: [0.5],
};

const LEAP: Pose = {
  ...STAND,
  pelvis: [0, 0.2, -0.16],
  chest: [0, 0.24, 0.1],
  head: [0, 0.345, 0.21],
  face: [0, 0.1, 0],
  ...paws(pair(0.045, 0.13, 0.22), pair(0.05, 0.075, -0.3)),
  tail: [0.1, 0.05, 0, 0],
};

export type Activity =
  | 'sit' | 'loaf' | 'sleep' | 'groom' | 'stretch' | 'window' | 'stand' | 'walk' | 'crouch' | 'jump';

const BASE: Record<Activity, Pose> = {
  sit: SIT, window: SIT, groom: SIT, loaf: LOAF, sleep: CURL,
  stretch: STRETCH, stand: STAND, walk: STAND, crouch: CROUCH, jump: LEAP,
};

export interface Motion {
  activity: Activity;
  /** Segundos que lleva en ello. */
  clock: number;
  /** Zancadas dadas; la parte decimal es el punto de la zancada. */
  gait: number;
  petted: boolean;
}

/** Postura para un instante: la de la actividad más su movimiento propio. */
export function poseAt({ activity, clock: t, gait, petted }: Motion): Pose {
  const pose = structuredClone(BASE[activity]);
  const breath = Math.sin(t * (activity === 'sleep' ? 1.5 : 2.3));
  pose.chest[1] += breath * 0.0022;
  pose.head[1] += breath * 0.0016;

  if (activity === 'walk') {
    const step = (paw: V, offset: number) => {
      const u = (((gait + offset) % 1) + 1) % 1;
      const stance = 0.62;
      if (u < stance) paw[2] += 0.07 - (u / stance) * 0.14;
      else {
        const s = (u - stance) / (1 - stance);
        paw[2] += -0.07 + (s * s * (3 - 2 * s)) * 0.14;
        paw[1] += Math.sin(s * Math.PI) * 0.036;
      }
    };
    // Los gatos andan moviendo primero las dos patas de un lado y luego las del otro.
    step(pose.backLeft, 0);
    step(pose.frontLeft, 0.75);
    step(pose.backRight, 0.5);
    step(pose.frontRight, 0.25);
    const beat = gait * Math.PI * 2;
    pose.pelvis[0] += Math.sin(beat) * 0.007;
    pose.chest[0] -= Math.sin(beat) * 0.006;
    pose.pelvis[1] += Math.sin(beat * 2) * 0.004;
    pose.head[1] += Math.sin(beat * 2 + 1) * 0.003;
    pose.tail[0] = 0.85;
    pose.tail[1] = 0.06 + Math.sin(beat) * 0.03;
    pose.tail[3] = Math.sin(beat + 0.8) * 0.09;
  }
  if (activity === 'groom') {
    // Lametones a la pata delantera, con pausas.
    const lick = Math.sin(t * 7) * (Math.sin(t * 0.9) > -0.6 ? 1 : 0);
    pose.frontRight = [-0.022, 0.235 + lick * 0.006, 0.15];
    pose.chest[0] += 0.008;
    pose.head = [-0.006, 0.318 + lick * 0.007, 0.108];
    pose.face = [-0.12, 0.62 + lick * 0.13, 0.12];
  }
  if (activity === 'window') {
    pose.face = [Math.sin(t * 0.35) * 0.45, -0.12 + Math.sin(t * 0.23) * 0.08, 0];
    pose.tail[2] += Math.sin(t * 1.4) * 0.1;
    pose.tail[3] += Math.sin(t * 1.4 - 0.7) * 0.09;
  }
  if (activity === 'stretch') {
    const reach = Math.sin(Math.min(1, t / 2.4) * Math.PI);
    pose.chest[1] -= reach * 0.02;
    pose.frontLeft[2] += reach * 0.02;
    pose.frontRight[2] += reach * 0.02;
  }
  if (activity === 'sit' || activity === 'loaf') {
    // La punta de la cola nunca está quieta del todo.
    pose.tail[3] += Math.sin(t * 1.1) * 0.05 * Math.max(0, Math.sin(t * 0.31));
  }
  if (petted && activity !== 'walk') {
    pose.head[1] += 0.012 + Math.sin(t * 2.6) * 0.004;
    pose.face = [Math.sin(t * 1.3) * 0.16, -0.24, Math.sin(t * 1.3 + 0.6) * 0.24];
    pose.tail[1] += Math.sin(t * 2.2) * 0.05;
    pose.tail[3] += Math.sin(t * 2.2) * 0.1;
  }
  return pose;
}

/** Acerca una postura a otra; `t` va de 0 a 1. */
export function approach(from: Pose, to: Pose, t: number) {
  for (const key of Object.keys(from) as (keyof Pose)[]) {
    const a: number[] = from[key];
    const b: number[] = to[key];
    for (let i = 0; i < a.length; i++) a[i]! += (b[i]! - a[i]!) * t;
  }
}

/** Punto intermedio de una articulación de dos tramos, doblada hacia `pole`. */
export function bend(a: V, c: V, first: number, second: number, pole: V): V {
  const line = sub(c, a);
  const reach = length(line);
  const dir = unit(line);
  if (reach >= first + second) return add(a, scale(line, first / (first + second)));
  const along = Math.max(-first, Math.min(first, (first ** 2 - second ** 2 + reach ** 2) / (2 * Math.max(reach, 1e-4))));
  const side = unit(sub(pole, scale(dir, dot(pole, dir))));
  return add(add(a, scale(dir, along)), scale(side, Math.sqrt(Math.max(0, first ** 2 - along ** 2))));
}

/** Hueso: tramo del cuerpo con su lado derecho, que fija cómo gira sobre sí mismo. */
export interface Bone {
  from: V;
  to: V;
  right: V;
}

export const BONES = [
  'loin', 'ribs', 'neck',
  'armL', 'forearmL', 'handL', 'armR', 'forearmR', 'handR',
  'thighL', 'shankL', 'footL', 'thighR', 'shankR', 'footR',
  ...Array.from({ length: TAIL_JOINTS - 1 }, (_, i) => `tail${i}`),
] as const;

/** Lado derecho de un tramo del tronco. */
function lateral(forward: V): V {
  // Un tramo casi vertical, como el de la cadera al sentarse, no debe darse la vuelta.
  const ahead = Math.max(0, forward[2]) + Math.abs(forward[1]) + 0.05;
  return unit([ahead, 0, -forward[0]]);
}

/** Coloca todos los huesos de una postura, en el orden de `BONES`. */
export function solve(pose: Pose): Bone[] {
  const { pelvis, chest, head } = pose;
  const middle = bend(pelvis, chest, SPINE, SPINE, pose.arch);
  const hipRight = lateral(unit(sub(middle, pelvis)));
  const chestRight = lateral(unit(sub(chest, middle)));
  const bones: Bone[] = [
    { from: pelvis, to: middle, right: hipRight },
    { from: middle, to: chest, right: chestRight },
    { from: chest, to: head, right: chestRight },
  ];

  const place = (origin: V, forward: V, right: V, offset: V): V => {
    const up = unit(cross(forward, right));
    return add(add(add(origin, scale(right, offset[0])), scale(up, offset[1])), scale(forward, offset[2]));
  };
  const chestAhead = unit(sub(chest, middle));
  const hipAhead = unit(sub(middle, pelvis));
  const [heel] = pose.heel;
  for (const [side, paw] of [[1, pose.frontLeft], [-1, pose.frontRight]] as const) {
    const shoulder = place(chest, chestAhead, chestRight, [side * 0.045, -0.034, 0.008]);
    const wrist = add(paw, [0, 0.032, -0.014]);
    const elbow = bend(shoulder, wrist, FRONT[0], FRONT[1], [side * 0.15, 0.6 * heel, -1]);
    bones.push(
      { from: shoulder, to: elbow, right: chestRight },
      { from: elbow, to: wrist, right: chestRight },
      { from: wrist, to: paw, right: chestRight },
    );
  }
  for (const [side, paw] of [[1, pose.backLeft], [-1, pose.backRight]] as const) {
    const hip = place(pelvis, hipAhead, hipRight, [side * 0.046, -0.02, 0.004]);
    const hock = add(paw, mix([0, 0.058, -0.036], [0, 0.008, -0.068], heel));
    const knee = bend(hip, hock, BACK[0], BACK[1], [side * 0.35, 0.35 * heel, 1]);
    bones.push(
      { from: hip, to: knee, right: hipRight },
      { from: knee, to: hock, right: hipRight },
      { from: hock, to: paw, right: hipRight },
    );
  }

  // La cola nace de la cadera y nunca atraviesa el suelo.
  const heading: V = [-hipRight[2], 0, hipRight[0]];
  let joint = add(pelvis, add(scale(heading, -0.05), [0, 0.014 - 0.05 * heel, 0]));
  const back = Math.atan2(-heading[0], -heading[2]);
  let [pitch, , yaw] = pose.tail;
  yaw += back;
  for (let i = 0; i < TAIL_JOINTS - 1; i++) {
    const next = add(joint, [
      Math.sin(yaw) * Math.cos(pitch) * TAIL_LENGTH,
      Math.sin(pitch) * TAIL_LENGTH,
      Math.cos(yaw) * Math.cos(pitch) * TAIL_LENGTH,
    ]);
    next[1] = Math.max(0.016, next[1]);
    bones.push({ from: joint, to: next, right: [Math.cos(yaw), 0, -Math.sin(yaw)] });
    joint = next;
    pitch += pose.tail[1];
    yaw += pose.tail[3];
  }
  return bones;
}
