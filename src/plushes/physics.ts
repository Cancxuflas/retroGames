import { FINGER, FINGER_RADIUS, fingerHeading, fingerPoint, FINGERS, HUB_RADIUS, OPEN } from '../games/claw/machine';
import type { PlushKind, Stuffing } from './kinds';

/** Caja maciza; en centímetros. */
export type Solid = readonly [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number];

/** Lo que rodea a los peluches: hasta dónde llegan las paredes y sobre qué se apoyan. */
export interface Surroundings {
  walls: { x: number; z: number };
  solids: readonly Solid[];
  /** Alguien que se abre paso entre los peluches. */
  pusher?: { at: readonly [number, number, number]; radius: number };
}

/** Peluche que alguien tiene cogido: dónde lo quiere y cómo lo gira. */
export interface Held {
  body: Body;
  at: [number, number, number];
  turn: Body['turn'];
}

const GRAVITY = 981;
const SUBSTEPS = 4;
/** Pasos seguidos sin moverse nadie para dejar de calcular el montón. */
const STEPS_TO_SLEEP = 20;
const ITERATIONS = 2;
/** Cuánto recupera su forma un peluche en cada pasada: menos es más blando. */
const STIFFNESS = 0.4;
const CLOTH = 0.55;
/** Los dedos llevan goma en la punta. */
const RUBBER = 0.75;
const FINGER_SPEED = 1.7;
/** Lo que tarda un peluche cogido en llegar adonde se le lleva, y su velocidad máxima. */
const HOLD_SECONDS = 0.07;
const HOLD_SPEED = 380;

export interface Body {
  kind: PlushKind;
  /** Primera bola y cuántas tiene. */
  first: number;
  size: number;
  /** Radio que lo contiene entero. */
  reach: number;
  position: [number, number, number];
  /** Giro, como cuaternión x, y, z, w. */
  turn: [number, number, number, number];
}

/** La pinza vista por la física: dónde cuelga la campana y cuánto abre cada dedo. */
export interface Claw {
  x: number;
  y: number;
  z: number;
  angles: number[];
  /** Hacia dónde empuja el motor. */
  closing: boolean;
  /** Fuerza del motor, de 0 a 1. */
  grip: number;
  /** La campana está tocando algo. */
  touching: boolean;
}

/**
 * Cuerpos blandos: cada peluche es un puñado de bolas que se mueven por su cuenta y que, en
 * cada paso, se acercan a la forma original (posiciones corregidas y «shape matching»).
 * Así se aplastan, ruedan y se enganchan en los dedos sin casos especiales.
 */
export class PlushPhysics {
  readonly bodies: Body[] = [];
  held: Held | null = null;
  private p: number[] = [];
  private old: number[] = [];
  private v: number[] = [];
  private rest: number[] = [];
  private r: number[] = [];
  /** Extremos de los tramos de cada dedo, ahora y en el paso anterior. */
  private joints: number[] = [];
  private oldJoints: number[] = [];
  private quiet = 0;
  private hub: [number, number, number] = [0, 0, 0];

  constructor(
    private readonly around: Surroundings,
    private readonly claw?: Claw,
    /** Con menos es más barato y menos preciso: sirve para lo que se ve de lejos. */
    private readonly substeps = SUBSTEPS,
  ) {
    if (!claw) return;
    this.hub = [claw.x, claw.y, claw.z];
    this.placeFingers(claw);
    this.oldJoints = this.joints;
  }

  add(kind: PlushKind, [x, y, z]: readonly [number, number, number], turn: Body['turn']): Body {
    const size = kind.stuffing.length;
    const center = [0, 1, 2].map((axis) => kind.stuffing.reduce((sum, ball) => sum + ball[axis]!, 0) / size);
    const body: Body = { kind, first: this.r.length, size, reach: 0, position: [x, y, z], turn: [...turn] };
    for (const ball of kind.stuffing) {
      const q = [ball[0] - center[0]!, ball[1] - center[1]!, ball[2] - center[2]!] as const;
      const [a, b, c] = rotate(turn, q[0], q[1], q[2]);
      this.rest.push(...q);
      this.p.push(x + a, y + b, z + c);
      this.old.push(x + a, y + b, z + c);
      this.v.push(0, 0, 0);
      this.r.push(ball[3]);
      body.reach = Math.max(body.reach, Math.hypot(...q) + ball[3]);
    }
    this.bodies.push(body);
    return body;
  }

  /** Dónde está ahora cada bola de un peluche, con su radio. */
  balls({ first, size }: Body): Stuffing[] {
    return Array.from({ length: size }, (_, i) => {
      const a = (first + i) * 3;
      return [this.p[a]!, this.p[a + 1]!, this.p[a + 2]!, this.r[first + i]!];
    });
  }

  /** Saca un peluche de la urna; sus bolas se quedan sin usar. */
  remove(body: Body) {
    this.bodies.splice(this.bodies.indexOf(body), 1);
  }

  /** Nadie se mueve más deprisa que `limit`, en centímetros por segundo. */
  isStill(limit = 4): boolean {
    return this.bodies.every(({ first, size }) => {
      for (let a = first * 3; a < (first + size) * 3; a++) if (Math.abs(this.v[a]!) > limit) return false;
      return true;
    });
  }

  update(dt: number) {
    const h = dt / this.substeps;
    const { claw } = this;
    const from = this.hub;
    if (claw) claw.touching = false;
    // Con todos quietos y la pinza arriba, solo se mueve la pinza.
    this.quiet = claw && this.isStill() ? this.quiet + 1 : 0;
    const isAsleep = this.quiet > STEPS_TO_SLEEP && this.bodies.every(({ position, reach }) => position[1] + reach < claw!.y - 20);
    for (let step = 1; step <= this.substeps; step++) {
      if (claw) {
        const t = step / this.substeps;
        this.hub = [from[0] + (claw.x - from[0]) * t, from[1] + (claw.y - from[1]) * t, from[2] + (claw.z - from[2]) * t];
        const speed = FINGER_SPEED * h * (claw.closing ? claw.grip : -1);
        claw.angles = claw.angles.map((angle) => Math.max(0, Math.min(OPEN, angle - speed)));
        this.oldJoints = this.joints;
        this.placeFingers(claw);
      }
      if (!isAsleep) this.substep(h);
    }
  }

  private substep(h: number) {
    const { p, old, v, held } = this;
    if (held) this.lead(held);
    for (const body of this.bodies) {
      const { first, size } = body;
      const pull = body === held?.body ? 0 : GRAVITY * h;
      for (let i = first * 3; i < (first + size) * 3; i += 3) {
        v[i + 1]! -= pull;
        for (let a = i; a < i + 3; a++) {
          old[a] = p[a]!;
          v[a]! *= 0.9985;
          p[a]! += v[a]! * h;
        }
      }
    }
    for (let i = 0; i < ITERATIONS; i++) {
      this.collideBodies();
      for (const body of this.bodies) {
        if (this.claw) this.collideClaw(body, this.claw);
        this.collideSolids(body);
        this.keepShape(body);
      }
    }
    for (const { first, size } of this.bodies) {
      for (let a = first * 3; a < (first + size) * 3; a++) v[a] = Math.max(-400, Math.min(400, (p[a]! - old[a]!) / h));
    }
  }

  /** Lleva las bolas de un peluche cogido hacia su sitio, sin atravesar lo que haya en medio. */
  private lead({ body, at, turn }: Held) {
    const { p, v, rest } = this;
    for (let i = body.first * 3; i < (body.first + body.size) * 3; i += 3) {
      const goal = rotate(turn, rest[i]!, rest[i + 1]!, rest[i + 2]!);
      const way = [0, 1, 2].map((axis) => (at[axis]! + goal[axis]! - p[i + axis]!) / HOLD_SECONDS);
      const speed = Math.hypot(...way);
      const k = speed > HOLD_SPEED ? HOLD_SPEED / speed : 1;
      for (let axis = 0; axis < 3; axis++) v[i + axis]! += (way[axis]! * k - v[i + axis]!) * 0.2;
    }
  }

  private placeFingers(claw: Claw) {
    const [x, y, z] = this.hub;
    const joints: number[] = [];
    for (let f = 0; f < FINGERS; f++) {
      const heading = fingerHeading(f);
      for (let j = 0; j < FINGER.length; j++) {
        const [r, dy] = fingerPoint(j, claw.angles[f]!);
        joints.push(x + Math.cos(heading) * r, y + dy, z + Math.sin(heading) * r);
      }
    }
    this.joints = joints;
  }

  /** Frena el deslizamiento de una bola respecto a lo que toca, hasta donde da el rozamiento. */
  private rub(i: number, nx: number, ny: number, nz: number, limit: number, mx = 0, my = 0, mz = 0) {
    const { p, old } = this;
    let dx = p[i]! - old[i]! - mx;
    let dy = p[i + 1]! - old[i + 1]! - my;
    let dz = p[i + 2]! - old[i + 2]! - mz;
    const along = dx * nx + dy * ny + dz * nz;
    dx -= along * nx;
    dy -= along * ny;
    dz -= along * nz;
    const slide = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (slide < 1e-9) return;
    const k = Math.min(1, limit / slide);
    p[i]! -= dx * k;
    p[i + 1]! -= dy * k;
    p[i + 2]! -= dz * k;
  }

  private collideBodies() {
    const { bodies, p, old, r } = this;
    for (let a = 0; a < bodies.length; a++) for (let b = a + 1; b < bodies.length; b++) {
      const A = bodies[a]!;
      const B = bodies[b]!;
      const gap = A.reach + B.reach + 1;
      const cx = A.position[0] - B.position[0];
      const cy = A.position[1] - B.position[1];
      const cz = A.position[2] - B.position[2];
      if (cx * cx + cy * cy + cz * cz > gap * gap) continue;
      for (let i = A.first; i < A.first + A.size; i++) for (let j = B.first; j < B.first + B.size; j++) {
        const m = i * 3;
        const n = j * 3;
        const dx = p[m]! - p[n]!;
        const dy = p[m + 1]! - p[n + 1]!;
        const dz = p[m + 2]! - p[n + 2]!;
        const touch = r[i]! + r[j]!;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= touch * touch || d2 < 1e-9) continue;
        const d = Math.sqrt(d2);
        const push = (touch - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        const nz = dz / d;
        const mx = (p[m]! - old[m]! + p[n]! - old[n]!) / 2;
        const my = (p[m + 1]! - old[m + 1]! + p[n + 1]! - old[n + 1]!) / 2;
        const mz = (p[m + 2]! - old[m + 2]! + p[n + 2]! - old[n + 2]!) / 2;
        p[m]! += nx * push;
        p[m + 1]! += ny * push;
        p[m + 2]! += nz * push;
        p[n]! -= nx * push;
        p[n + 1]! -= ny * push;
        p[n + 2]! -= nz * push;
        this.rub(m, nx, ny, nz, push * CLOTH, mx, my, mz);
        this.rub(n, nx, ny, nz, push * CLOTH, mx, my, mz);
      }
    }
  }

  private collideSolids({ first, size }: Body) {
    const { p, r } = this;
    const { walls, solids, pusher } = this.around;
    for (let k = first; k < first + size; k++) {
      const i = k * 3;
      const radius = r[k]!;
      if (pusher) {
        const away = [0, 1, 2].map((axis) => p[i + axis]! - pusher.at[axis]!);
        const d = Math.hypot(...away);
        const over = radius + pusher.radius - d;
        if (over > 0 && d > 1e-6) for (let axis = 0; axis < 3; axis++) p[i + axis]! += (away[axis]! / d) * over * 0.5;
      }
      for (const [axis, wall] of [[0, walls.x], [2, walls.z]] as const) {
        const over = Math.abs(p[i + axis]!) + radius - wall;
        if (over <= 0) continue;
        const side = Math.sign(p[i + axis]!);
        p[i + axis]! -= side * over;
        this.rub(i, axis === 0 ? -side : 0, 0, axis === 2 ? -side : 0, over * 0.25);
      }
      for (const [x0, x1, y0, y1, z0, z1] of solids) {
        const x = p[i]!;
        const y = p[i + 1]!;
        const z = p[i + 2]!;
        if (x < x0 - radius || x > x1 + radius || y > y1 + radius || z < z0 - radius || z > z1 + radius || y < y0) continue;
        let nx = x - Math.max(x0, Math.min(x1, x));
        let ny = y - Math.max(y0, Math.min(y1, y));
        let nz = z - Math.max(z0, Math.min(z1, z));
        let d = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (d >= radius) continue;
        if (d < 1e-6) {
          // El centro ya está dentro: sale por la cara más cercana.
          const exits = [x - x0, x1 - x, y1 - y, z - z0, z1 - z];
          const near = exits.indexOf(Math.min(...exits));
          [nx, ny, nz] = ([[-1, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1]] as const)[near]!;
          d = -exits[near]!;
        } else {
          nx /= d;
          ny /= d;
          nz /= d;
        }
        const push = radius - d;
        p[i]! += nx * push;
        p[i + 1]! += ny * push;
        p[i + 2]! += nz * push;
        this.rub(i, nx, ny, nz, push * CLOTH);
      }
    }
  }

  private collideClaw(body: Body, claw: Claw) {
    const { p, r, hub, joints, oldJoints } = this;
    if (body.position[1] + body.reach < hub[1] - 16) return;
    const apart = Math.hypot(body.position[0] - hub[0], body.position[2] - hub[2]);
    if (apart > body.reach + 14) return;
    // Un motor flojo cede más cuando el peluche empuja.
    const give = 0.22 / Math.max(0.15, claw.grip);
    for (let k = body.first; k < body.first + body.size; k++) {
      const i = k * 3;
      const hx = p[i]! - hub[0];
      const hy = p[i + 1]! - hub[1];
      const hz = p[i + 2]! - hub[2];
      const hd = Math.sqrt(hx * hx + hy * hy + hz * hz);
      const over = r[k]! + HUB_RADIUS - hd;
      if (over > 0 && hd > 1e-6) {
        claw.touching = true;
        p[i]! += (hx / hd) * over;
        p[i + 1]! += (hy / hd) * over;
        p[i + 2]! += (hz / hd) * over;
      }
      for (let f = 0; f < FINGERS; f++) {
        const heading = fingerHeading(f);
        const out = [Math.cos(heading), Math.sin(heading)] as const;
        for (let s = 0; s < FINGER.length - 1; s++) {
          const a = (f * FINGER.length + s) * 3;
          const ax = joints[a]!;
          const ay = joints[a + 1]!;
          const az = joints[a + 2]!;
          const bx = joints[a + 3]! - ax;
          const by = joints[a + 4]! - ay;
          const bz = joints[a + 5]! - az;
          const t = Math.max(0, Math.min(1, ((p[i]! - ax) * bx + (p[i + 1]! - ay) * by + (p[i + 2]! - az) * bz) / (bx * bx + by * by + bz * bz)));
          const cx = ax + bx * t;
          const cy = ay + by * t;
          const cz = az + bz * t;
          const dx = p[i]! - cx;
          const dy = p[i + 1]! - cy;
          const dz = p[i + 2]! - cz;
          const touch = r[k]! + FINGER_RADIUS;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= touch * touch || d2 < 1e-9) continue;
          const d = Math.sqrt(d2);
          const nx = dx / d;
          const ny = dy / d;
          const nz = dz / d;
          // Brazo de palanca: cómo se mueve este punto del dedo al abrirse.
          const jx = joints[f * FINGER.length * 3]!;
          const jy = joints[f * FINGER.length * 3 + 1]!;
          const jz = joints[f * FINGER.length * 3 + 2]!;
          const radial = (cx - jx) * out[0] + (cz - jz) * out[1];
          const rise = cy - jy;
          const lever = -rise * (nx * out[0] + nz * out[1]) + radial * ny;
          const arm = Math.max(16, radial * radial + rise * rise);
          const yielding = (give * lever * lever) / arm;
          const push = (touch - d) / (1 + yielding);
          p[i]! += nx * push;
          p[i + 1]! += ny * push;
          p[i + 2]! += nz * push;
          claw.angles[f] = Math.max(0, Math.min(OPEN, claw.angles[f]! - (push * give * lever) / arm));
          const mx = ax + bx * t - (oldJoints[a]! + (oldJoints[a + 3]! - oldJoints[a]!) * t);
          const my = ay + by * t - (oldJoints[a + 1]! + (oldJoints[a + 4]! - oldJoints[a + 1]!) * t);
          const mz = az + bz * t - (oldJoints[a + 2]! + (oldJoints[a + 5]! - oldJoints[a + 2]!) * t);
          this.rub(i, nx, ny, nz, push * RUBBER, mx, my, mz);
        }
      }
    }
  }

  /** Busca el giro que mejor encaja la forma original y acerca cada bola a su sitio. */
  private keepShape(body: Body) {
    const { p, rest } = this;
    const { first, size, turn, position } = body;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    const from = first * 3;
    const to = (first + size) * 3;
    for (let i = from; i < to; i += 3) {
      cx += p[i]!;
      cy += p[i + 1]!;
      cz += p[i + 2]!;
    }
    cx /= size;
    cy /= size;
    cz /= size;
    for (let pass = 0; pass < 2; pass++) {
      let wx = 0;
      let wy = 0;
      let wz = 0;
      let fit = 1e-6;
      for (let i = from; i < to; i += 3) {
        const [a, b, c] = rotate(turn, rest[i]!, rest[i + 1]!, rest[i + 2]!);
        const x = p[i]! - cx;
        const y = p[i + 1]! - cy;
        const z = p[i + 2]! - cz;
        wx += b * z - c * y;
        wy += c * x - a * z;
        wz += a * y - b * x;
        fit += a * x + b * y + c * z;
      }
      const k = 1 / Math.max(1e-6, Math.abs(fit));
      spin(turn, wx * k, wy * k, wz * k);
    }
    for (let i = from; i < to; i += 3) {
      const [a, b, c] = rotate(turn, rest[i]!, rest[i + 1]!, rest[i + 2]!);
      p[i]! += (cx + a - p[i]!) * STIFFNESS;
      p[i + 1]! += (cy + b - p[i + 1]!) * STIFFNESS;
      p[i + 2]! += (cz + c - p[i + 2]!) * STIFFNESS;
    }
    position[0] = cx;
    position[1] = cy;
    position[2] = cz;
  }
}

/** Gira un punto con un cuaternión. */
export function rotate([x, y, z, w]: Body['turn'], a: number, b: number, c: number): [number, number, number] {
  const tx = 2 * (y * c - z * b);
  const ty = 2 * (z * a - x * c);
  const tz = 2 * (x * b - y * a);
  return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx];
}

/** Añade a un cuaternión un giro pequeño, dado como eje por ángulo. */
function spin(q: Body['turn'], x: number, y: number, z: number) {
  const angle = Math.sqrt(x * x + y * y + z * z);
  if (angle < 1e-9) return;
  const s = Math.sin(angle / 2) / angle;
  const c = Math.cos(angle / 2);
  const [a, b, d] = [x * s, y * s, z * s];
  const [qx, qy, qz, qw] = q;
  q[0] = c * qx + a * qw + b * qz - d * qy;
  q[1] = c * qy - a * qz + b * qw + d * qx;
  q[2] = c * qz + a * qy - b * qx + d * qw;
  q[3] = c * qw - a * qx - b * qy - d * qz;
  const n = Math.hypot(...q);
  for (let i = 0; i < 4; i++) q[i]! /= n;
}
