import {
  BALL_RADIUS,
  BUMPERS,
  DROPS,
  FLIPPER,
  FLIPPER_PIVOTS,
  GATES,
  type Material,
  PLUNGER,
  type Point,
  POSTS,
  railAt,
  RAILS,
  RAMP_MOUTHS,
  SAUCER,
  type SensorId,
  SENSORS,
  SLINGS,
  STANDUPS,
  WALLS,
} from './table';

/**
 * Física propia en pulgadas y segundos. La bola rueda sobre un tablero inclinado
 * 6,5 grados, así que solo le llega una parte de la gravedad, y al rodar pierde
 * además 2/7 de la aceleración en ponerse a girar.
 */
const EARTH = 386;
const ROLLING = 5 / 7;
const SLOPE = (6.5 * Math.PI) / 180;
export const GRAVITY = EARTH * Math.sin(SLOPE) * ROLLING;
const RAMP_GRAVITY = EARTH * Math.cos(SLOPE) * ROLLING;
/** Pasos por fotograma: a la velocidad máxima la bola avanza menos que su radio. */
const SUBSTEPS = 16;
const MAX_SPEED = 190;

const BUMPER_KICK = 40;
const SLING_KICK = 36;
const FLIPPER_ACCELERATION = 2600;
const FLIPPER_SPEED = 25;
const RETURN_SPEED = 14;

const SURFACE: Record<Material | 'target' | 'flipper', { bounce: number; friction: number }> = {
  rail: { bounce: 0.42, friction: 0.06 },
  steel: { bounce: 0.45, friction: 0.05 },
  rubber: { bounce: 0.72, friction: 0.25 },
  apron: { bounce: 0.2, friction: 0.05 },
  target: { bounce: 0.35, friction: 0.12 },
  flipper: { bounce: 0.62, friction: 0.2 },
};

export interface Ball {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Sobre una rampa la bola se mueve en una sola dimensión, a lo largo de ella. */
  rail: { index: 0 | 1; s: number; v: number } | null;
  /** Segundos que lleva atrapada en el agujero, o null si está libre. */
  held: number | null;
  /** Segundos sin apenas moverse: sirve para buscar bolas atascadas. */
  still: number;
  inside: Set<SensorId>;
}

export interface Flipper {
  pivot: Point;
  side: 1 | -1;
  /** Ángulo sobre la horizontal en radianes, positivo hacia arriba. */
  angle: number;
  speed: number;
  pressed: boolean;
}

export type HitTarget = 'bumper' | 'sling' | 'drop' | 'stand' | 'wall' | 'flipper';

export type PhysicsEvent =
  | { type: 'hit'; target: HitTarget; index: number; force: number; ball: Ball }
  | { type: 'sensor'; id: SensorId; ball: Ball }
  | { type: 'rampIn' | 'rampDone' | 'rampBack'; index: 0 | 1; ball: Ball }
  | { type: 'saucer'; ball: Ball };

interface Collider {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  radius: number;
  bounce: number;
  friction: number;
  target: HitTarget;
  index: number;
  oneWay?: boolean;
}

const rad = (degrees: number) => (degrees * Math.PI) / 180;

function segment(
  a: Point,
  b: Point,
  radius: number,
  surface: keyof typeof SURFACE,
  target: HitTarget = 'wall',
  index = 0,
): Collider {
  return { ax: a[0], ay: a[1], bx: b[0], by: b[1], radius, ...SURFACE[surface], target, index };
}

function buildColliders(): Collider[] {
  const list: Collider[] = [];
  for (const wall of WALLS) {
    for (let i = 1; i < wall.points.length; i++) {
      list.push(segment(wall.points[i - 1]!, wall.points[i]!, wall.radius, wall.material));
    }
  }
  for (const post of POSTS) list.push(segment(post.at, post.at, post.radius, 'rubber'));
  BUMPERS.forEach((bumper, i) =>
    list.push(segment(bumper.at, bumper.at, bumper.radius, 'rubber', 'bumper', i)),
  );
  SLINGS.forEach(([a, b, c], i) => {
    list.push(segment(a, b, 0.2, 'rubber'), segment(b, c, 0.2, 'rubber'));
    list.push(segment(a, c, 0.2, 'rubber', 'sling', i));
  });
  DROPS.forEach(([a, b], i) => list.push(segment(a, b, 0.09, 'target', 'drop', i)));
  STANDUPS.forEach(([a, b], i) => list.push(segment(a, b, 0.12, 'target', 'stand', i)));
  for (const [a, b] of GATES) list.push({ ...segment(a, b, 0.06, 'steel'), oneWay: true });
  return list;
}

export class Physics {
  balls: Ball[] = [];
  readonly flippers: [Flipper, Flipper] = [
    { pivot: FLIPPER_PIVOTS[0], side: 1, angle: rad(FLIPPER.rest), speed: 0, pressed: false },
    { pivot: FLIPPER_PIVOTS[1], side: -1, angle: rad(FLIPPER.rest), speed: 0, pressed: false },
  ];
  readonly dropsDown = [false, false, false];
  /** Los eventos se entregan al terminar cada fotograma, en orden. */
  events: PhysicsEvent[] = [];

  private nextId = 1;
  private readonly colliders = buildColliders();

  addBall(x: number = PLUNGER.x, y: number = PLUNGER.y + BALL_RADIUS): Ball {
    const ball: Ball = {
      id: this.nextId++,
      x,
      y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rail: null,
      held: null,
      still: 0,
      inside: new Set(),
    };
    this.balls.push(ball);
    return ball;
  }

  /** La bola que descansa sobre el lanzador, si la hay. */
  get waiting(): Ball | undefined {
    return this.balls.find(
      (ball) => ball.x > 18.5 && ball.y < PLUNGER.y + BALL_RADIUS + 0.25 && ball.vy < 3,
    );
  }

  nudge(dx: number, dy: number) {
    for (const ball of this.balls) {
      if (ball.rail || ball.held !== null || ball.x > 18.5) continue;
      ball.vx += dx;
      ball.vy += dy;
    }
  }

  step(dt: number, plungerPull: number) {
    this.events = [];
    const sub = dt / SUBSTEPS;
    for (let i = 0; i < SUBSTEPS; i++) {
      for (const flipper of this.flippers) moveFlipper(flipper, sub);
      for (const ball of this.balls) this.moveBall(ball, sub, plungerPull);
      this.collideBalls();
    }
    for (const ball of this.balls) {
      const slow = !ball.rail && ball.held === null && Math.hypot(ball.vx, ball.vy) < 1.5;
      ball.still = slow ? ball.still + dt : 0;
    }
  }

  private moveBall(ball: Ball, dt: number, pull: number) {
    if (ball.held !== null) {
      ball.held += dt;
      return;
    }
    if (ball.rail) {
      this.moveOnRail(ball, dt);
      return;
    }
    ball.vy -= GRAVITY * dt;
    const drag = 1 - 0.09 * dt;
    ball.vx *= drag;
    ball.vy *= drag;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > MAX_SPEED) {
      ball.vx *= MAX_SPEED / speed;
      ball.vy *= MAX_SPEED / speed;
    }
    const beforeY = ball.y;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.z > 0) this.fall(ball, dt);

    for (const collider of this.colliders) this.collide(ball, collider);
    for (const [i, flipper] of this.flippers.entries()) this.collideFlipper(ball, flipper, i);

    // Tope del lanzador: baja mientras el jugador tira de él.
    if (ball.x > 18.5) {
      const top = PLUNGER.y - pull * PLUNGER.travel + BALL_RADIUS;
      if (ball.y < top) {
        ball.y = top;
        ball.vy = Math.abs(ball.vy) < 6 ? 0 : -ball.vy * 0.25;
      }
    }
    this.checkSensors(ball, beforeY);
  }

  private fall(ball: Ball, dt: number) {
    ball.vz -= EARTH * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = ball.vz < -18 ? -ball.vz * 0.28 : 0;
      if (ball.vz > 0) ball.z = 0.001;
    }
  }

  private moveOnRail(ball: Ball, dt: number) {
    const { rail } = ball;
    if (!rail) return;
    const path = RAILS[rail.index];
    const from = railAt(path, rail.s - 0.1);
    const to = railAt(path, rail.s + 0.1);
    const span = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) || 1;
    const climb = (GRAVITY * (to[1] - from[1]) + RAMP_GRAVITY * (to[2] - from[2])) / span;
    rail.v -= climb * dt;
    rail.v *= 1 - 0.55 * dt;
    rail.s += rail.v * dt;
    [ball.x, ball.y, ball.z] = railAt(path, rail.s);

    const direction = [(to[0] - from[0]) / span, (to[1] - from[1]) / span] as const;
    ball.vx = direction[0] * rail.v;
    ball.vy = direction[1] * rail.v;
    if (rail.s <= 0 && rail.v < 0) {
      // Sin fuerza para subir: vuelve por donde ha entrado.
      ball.rail = null;
      ball.y = RAMP_MOUTHS[rail.index]!.y - 0.02;
      ball.z = 0;
      this.events.push({ type: 'rampBack', index: rail.index, ball });
    } else if (rail.s >= path.length) {
      ball.rail = null;
      ball.vx *= 0.35;
      ball.vy = -Math.min(16, Math.abs(ball.vy) * 0.5);
      ball.vz = 0;
      this.events.push({ type: 'rampDone', index: rail.index, ball });
    }
  }

  private checkSensors(ball: Ball, beforeY: number) {
    for (const sensor of SENSORS) {
      const within = Math.abs(ball.x - sensor.at[0]) < sensor.half;
      const inside = within && Math.abs(ball.y - sensor.at[1]) < 0.4;
      if (inside && !ball.inside.has(sensor.id)) {
        ball.inside.add(sensor.id);
        this.events.push({ type: 'sensor', id: sensor.id, ball });
      } else if (!inside) ball.inside.delete(sensor.id);
    }
    if (ball.z > 0.3) return;
    RAMP_MOUTHS.forEach((mouth, i) => {
      const crosses = beforeY < mouth.y && ball.y >= mouth.y && Math.abs(ball.x - mouth.x) < mouth.half;
      if (!crosses || ball.vy <= 0) return;
      const index = i as 0 | 1;
      ball.rail = { index, s: 0, v: Math.hypot(ball.vx * 0.5, ball.vy) };
      this.events.push({ type: 'rampIn', index, ball });
    });
    const gap = Math.hypot(ball.x - SAUCER.x, ball.y - SAUCER.y);
    if (!ball.rail && gap < 0.42 && Math.hypot(ball.vx, ball.vy) < 74) {
      ball.held = 0;
      ball.x = SAUCER.x;
      ball.y = SAUCER.y;
      ball.z = -0.3;
      ball.vx = ball.vy = ball.vz = 0;
      this.events.push({ type: 'saucer', ball });
    }
  }

  /** Expulsa hacia las palas la bola atrapada en el agujero. */
  eject(ball: Ball, spread: number) {
    ball.held = null;
    ball.z = 0;
    ball.y = SAUCER.y - 0.75;
    ball.vx = spread;
    ball.vy = -26;
  }

  private collide(ball: Ball, c: Collider) {
    if (c.target === 'drop' && this.dropsDown[c.index]) return;
    const reach = c.radius + BALL_RADIUS;
    const ex = c.bx - c.ax;
    const ey = c.by - c.ay;
    const px = ball.x - c.ax;
    const py = ball.y - c.ay;
    const lengthSquared = ex * ex + ey * ey;
    const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, (px * ex + py * ey) / lengthSquared));
    const dx = px - ex * t;
    const dy = py - ey * t;
    const distanceSquared = dx * dx + dy * dy;
    if (distanceSquared >= reach * reach) return;
    if (c.oneWay) {
      // Solo frena a la bola que está al otro lado y baja.
      const above = ex * py - ey * px > 0 === ex > 0;
      if (!above || ball.vy > 0) return;
    }
    const distance = Math.sqrt(distanceSquared) || 0.0001;
    const nx = dx / distance;
    const ny = dy / distance;
    ball.x += nx * (reach - distance);
    ball.y += ny * (reach - distance);
    const force = bounce(ball, nx, ny, 0, 0, c.bounce, c.friction);
    if (force <= 0) return;

    if (c.target === 'bumper' && force > 2) {
      const out = ball.vx * nx + ball.vy * ny;
      ball.vx += nx * Math.max(0, BUMPER_KICK - out);
      ball.vy += ny * Math.max(0, BUMPER_KICK - out);
    } else if (c.target === 'sling') {
      if (force < 7 || t < 0.08 || t > 0.92) return;
      ball.vx += nx * SLING_KICK;
      ball.vy += ny * SLING_KICK;
    } else if (c.target === 'wall' && force < 9) return;
    this.events.push({ type: 'hit', target: c.target, index: c.index, force, ball });
  }

  private collideFlipper(ball: Ball, flipper: Flipper, index: number) {
    const cos = Math.cos(flipper.angle) * flipper.side;
    const sin = Math.sin(flipper.angle);
    const px = ball.x - flipper.pivot[0];
    const py = ball.y - flipper.pivot[1];
    const along = Math.max(0, Math.min(FLIPPER.length, px * cos + py * sin));
    const radius = FLIPPER.base + ((FLIPPER.tip - FLIPPER.base) * along) / FLIPPER.length;
    const dx = px - cos * along;
    const dy = py - sin * along;
    const distance = Math.hypot(dx, dy) || 0.0001;
    const reach = radius + BALL_RADIUS;
    if (distance >= reach) return;
    const nx = dx / distance;
    const ny = dy / distance;
    ball.x += nx * (reach - distance);
    ball.y += ny * (reach - distance);
    // Velocidad de la goma en el punto de contacto.
    const spin = flipper.speed * flipper.side;
    const cx = px - nx * BALL_RADIUS;
    const cy = py - ny * BALL_RADIUS;
    const { bounce: e, friction } = SURFACE.flipper;
    const force = bounce(ball, nx, ny, -cy * spin, cx * spin, e, friction);
    if (force > 9) this.events.push({ type: 'hit', target: 'flipper', index, force, ball });
  }

  private collideBalls() {
    for (let i = 0; i < this.balls.length; i++) {
      for (let j = i + 1; j < this.balls.length; j++) {
        const a = this.balls[i]!;
        const b = this.balls[j]!;
        if (a.rail || b.rail || a.held !== null || b.held !== null) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy) || 0.0001;
        const overlap = BALL_RADIUS * 2 - distance;
        if (overlap <= 0) continue;
        const nx = dx / distance;
        const ny = dy / distance;
        a.x -= (nx * overlap) / 2;
        a.y -= (ny * overlap) / 2;
        b.x += (nx * overlap) / 2;
        b.y += (ny * overlap) / 2;
        const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (closing <= 0) continue;
        const impulse = closing * 0.96;
        a.vx -= nx * impulse;
        a.vy -= ny * impulse;
        b.vx += nx * impulse;
        b.vy += ny * impulse;
      }
    }
  }
}

function moveFlipper(flipper: Flipper, dt: number) {
  const target = rad(flipper.pressed ? FLIPPER.up : FLIPPER.rest);
  const limit = flipper.pressed ? FLIPPER_SPEED : -RETURN_SPEED;
  flipper.speed += Math.sign(limit) * FLIPPER_ACCELERATION * dt;
  flipper.speed = flipper.pressed ? Math.min(limit, flipper.speed) : Math.max(limit, flipper.speed);
  flipper.angle += flipper.speed * dt;
  const arrived = flipper.pressed ? flipper.angle >= target : flipper.angle <= target;
  if (arrived) {
    flipper.angle = target;
    flipper.speed = 0;
  }
}

/**
 * Resuelve el choque contra una superficie que puede estar en movimiento.
 * Devuelve la velocidad de impacto, o 0 si la bola ya se alejaba.
 */
function bounce(
  ball: Ball,
  nx: number,
  ny: number,
  surfaceX: number,
  surfaceY: number,
  elasticity: number,
  friction: number,
): number {
  const rx = ball.vx - surfaceX;
  const ry = ball.vy - surfaceY;
  const into = -(rx * nx + ry * ny);
  if (into <= 0) return 0;
  // La goma devuelve menos cuanto más fuerte es el golpe, y nada si es muy leve.
  const e = into < 2.5 ? 0 : elasticity / (1 + into * 0.0028);
  const tx = -ny;
  const ty = nx;
  const slip = rx * tx + ry * ty;
  const grip = Math.min(friction * (1 + e) * into, (Math.abs(slip) * 2) / 7) * Math.sign(slip);
  ball.vx += nx * into * (1 + e) - tx * grip;
  ball.vy += ny * into * (1 + e) - ty * grip;
  return into;
}
