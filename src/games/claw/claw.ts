import { type PlushId, PLUSHES } from '../../plushes/kinds';
import { type Game, type GameContext, IDLE_INPUT, type Input, STEP } from '../../engine/types';
import { drawClaw } from './drawClaw';
import { BOX, CHUTE, DROP, HOME, OPEN, RAIL, REACH, SOLIDS } from './machine';
import { type Body, type Claw as Pincer, PlushPhysics } from '../../plushes/physics';

export const TRIES = 5;
export const TRY_SECONDS = 25;
const TROLLEY_SPEED = 17;
const TROLLEY_PULL = 110;
const FALL_SPEED = 24;
const LIFT_SPEED = 21;
/** La campana no baja más: las puntas ya rozan el suelo. */
const LOWEST = 14.8;
const LIFT_POINTS = 60;
/** Agarre al cerrar y al llevarse el premio: el motor afloja, como en las de verdad. */
export const MOTOR = { firm: 0.62, tired: 0.6 } as const;

/** `aim` lo maneja el jugador; el resto lo hace la máquina. */
export type Phase = 'aim' | 'fall' | 'close' | 'lift' | 'carry' | 'release' | 'over';

/** Máquina de gancho. La pinza cuelga de un cable y coge lo que su fuerza y la puntería permitan. */
export class Claw implements Game {
  score = 0;
  isOver = false;
  ending: string | null = null;
  epilogue: string | null = null;
  phase: Phase = 'aim';
  /** Segundos en la fase actual. */
  clock = 0;
  time = 0;
  tries = TRIES;
  timeLeft = TRY_SECONDS;
  /** Se mira desde el lateral, para calcular el fondo. */
  fromSide = false;
  readonly prizes: PlushId[] = [];
  /** Aviso del marcador y lo que le queda. */
  message = '';
  messageTime = 0;
  /** El carro del raíl; la pinza cuelga de él y se balancea. */
  readonly trolley = { x: DROP.x, z: DROP.z, vx: 0, vz: 0 };
  readonly swing = { x: 0, z: 0, vx: 0, vz: 0 };
  readonly pincer: Pincer = { x: DROP.x, y: HOME, z: DROP.z, angles: [OPEN, OPEN, OPEN], closing: false, grip: MOTOR.firm, touching: false };
  readonly physics: PlushPhysics;
  /** Lo que lleva cogido al llegar arriba, para saber si se le cae. */
  private held: Body | null = null;
  private target: Body | null = null;

  /** `isDemo`: física más barata para la máquina que juega sola al fondo de la sala. */
  constructor(private readonly ctx: GameContext, isDemo = false) {
    this.physics = new PlushPhysics({ walls: BOX, solids: SOLIDS }, this.pincer, isDemo ? 2 : undefined);
    this.fill();
  }

  get bodies(): readonly Body[] {
    return this.physics.bodies;
  }

  /** Echa los peluches desde arriba y los deja asentarse. */
  private fill() {
    const { random } = this.ctx;
    const bag = PLUSHES.flatMap((kind) => Array.from({ length: kind.count }, () => kind));
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [bag[i], bag[j]] = [bag[j]!, bag[i]!];
    }
    // Lejos del hueco: cuatro columnas al fondo y dos a la derecha del murete.
    const spots = [[-20, -16], [-6.5, -16], [7, -16], [20.5, -16], [1, 0], [20, 0], [1, 16.5], [20, 16.5], [-20, -3]] as const;
    bag.forEach((kind, i) => {
      const [x, z] = spots[i % spots.length]!;
      const [a, b, c] = [random(), random(), random()].map((v) => v * Math.PI * 2) as [number, number, number];
      const s = Math.sqrt(random());
      const t = Math.sqrt(1 - s * s);
      this.physics.add(kind, [x + (random() - 0.5) * 2, 11 + Math.floor(i / spots.length) * 19, z + (random() - 0.5) * 2], [
        s * Math.sin(a), s * Math.cos(a), t * Math.sin(b + c), t * Math.cos(b + c),
      ]);
    });
    for (let t = 0; t < 2.2; t += STEP) this.physics.update(STEP);
    // Los que hayan caído en el hueco no son premio de nadie.
    for (const body of [...this.bodies]) if (this.isInChute(body)) this.physics.remove(body);
  }

  private isInChute({ position: [x, y, z] }: Body) {
    return y < 0 || (x < CHUTE.right && z > CHUTE.back && y < CHUTE.wall);
  }

  private say(message: string, seconds = 2.2) {
    this.message = message;
    this.messageTime = seconds;
  }

  private go(phase: Phase) {
    this.phase = phase;
    this.clock = 0;
  }

  update(dt: number, input: Input) {
    this.time += dt;
    this.clock += dt;
    this.messageTime = Math.max(0, this.messageTime - dt);
    if (this.isOver) return;
    if (input.tapped.includes('alt')) this.fromSide = !this.fromSide;
    this[this.phase as Exclude<Phase, 'over'>](dt, input);
    this.hang(dt);
    this.physics.update(dt);
    this.collect();
  }

  /** Lleva el carro hacia una velocidad, con la inercia de un motor pequeño. */
  private drive(dt: number, x: number, z: number) {
    const { trolley } = this;
    const pull = TROLLEY_PULL * dt;
    trolley.vx += Math.max(-pull, Math.min(pull, x * TROLLEY_SPEED - trolley.vx));
    trolley.vz += Math.max(-pull, Math.min(pull, z * TROLLEY_SPEED - trolley.vz));
  }

  /** Mueve el carro y deja que la pinza se balancee al final del cable. */
  private hang(dt: number) {
    const { trolley, swing, pincer } = this;
    const pendulum = 981 / (RAIL - pincer.y);
    for (const [axis, speed] of [['x', 'vx'], ['z', 'vz']] as const) {
      const before = trolley[axis];
      const next = before + trolley[speed] * dt;
      trolley[axis] = Math.max(-REACH[axis], Math.min(REACH[axis], next));
      if (trolley[axis] !== next) trolley[speed] = 0;
      // La pinza se queda atrás lo que avanza el carro y vuelve como un péndulo.
      swing[speed] += (-pendulum * swing[axis] - 1.1 * swing[speed]) * dt;
      swing[axis] += swing[speed] * dt - (trolley[axis] - before) * 0.32;
      swing[axis] = Math.max(-6, Math.min(6, swing[axis]));
    }
    pincer.x = trolley.x + swing.x;
    pincer.z = trolley.z + swing.z;
  }

  private aim(dt: number, input: Input) {
    const seconds = Math.ceil(this.timeLeft);
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (Math.ceil(this.timeLeft) !== seconds && seconds <= 6) this.ctx.play('rollover');
    const x = Number(input.right) - Number(input.left);
    const z = Number(input.down) - Number(input.up);
    this.drive(dt, x, z);
    this.hum(x !== 0 || z !== 0);
    // El primer instante no cuenta: la pulsación de «Jugar» no debe soltar la pinza.
    if ((input.tapped.includes('action') && this.clock > 0.3) || this.timeLeft === 0) {
      this.tries--;
      this.go('fall');
      this.ctx.play('switch');
    }
  }

  private fall(dt: number, input: Input) {
    this.drive(dt, 0, 0);
    this.hum(true);
    const { pincer } = this;
    pincer.y = Math.max(LOWEST, pincer.y - FALL_SPEED * dt);
    const isStopped = input.tapped.includes('action') && this.clock > 0.25;
    if (pincer.touching || pincer.y === LOWEST || isStopped) {
      pincer.closing = true;
      pincer.grip = MOTOR.firm * (0.92 + this.ctx.random() * 0.16);
      this.go('close');
      this.ctx.play('plunger');
    }
  }

  private close(dt: number) {
    this.drive(dt, 0, 0);
    if (this.clock > 0.85) this.go('lift');
  }

  private lift(dt: number) {
    const { pincer } = this;
    this.hum(true);
    pincer.y = Math.min(HOME, pincer.y + LIFT_SPEED * Math.min(1, this.clock * 3) * dt);
    if (pincer.y < HOME) return;
    pincer.grip *= MOTOR.tired;
    // El tope da un tirón: lo que iba mal cogido suele soltarse aquí.
    this.swing.vx += (this.ctx.random() - 0.5) * 16;
    this.swing.vz += (this.ctx.random() - 0.5) * 16;
    this.held = this.bodies.find((body) => body.position[1] > HOME - 22) ?? null;
    if (this.held) {
      this.score += LIFT_POINTS;
      this.ctx.play('bell');
    }
    this.go('carry');
  }

  private carry(dt: number) {
    const { trolley } = this;
    const near = (from: number, to: number) => Math.max(-1, Math.min(1, (to - from) / 3));
    this.drive(dt, near(trolley.x, DROP.x), near(trolley.z, DROP.z));
    this.hum(true);
    if (this.held && this.held.position[1] < HOME - 26) {
      this.held = null;
      this.say('¡Se ha soltado!');
      this.ctx.play('drain');
    }
    if (Math.hypot(trolley.x - DROP.x, trolley.z - DROP.z) < 0.5 && this.clock > 0.7) {
      this.pincer.closing = false;
      this.go('release');
      this.ctx.play('drop');
    }
  }

  private release(dt: number) {
    this.drive(dt, 0, 0);
    if (this.clock < 1.7) return;
    this.held = null;
    this.target = null;
    if (this.tries > 0) {
      this.timeLeft = TRY_SECONDS;
      this.go('aim');
      return;
    }
    this.go('over');
    this.isOver = true;
    const { length } = this.prizes;
    if (length) {
      this.ending = length === 1 ? '¡Te llevas un peluche!' : `¡Te llevas ${length} peluches!`;
      this.epilogue = length === 1 ? 'Te espera en tu habitación.' : 'Te esperan en tu habitación.';
    }
    this.ctx.play(length ? 'levelUp' : 'lose');
  }

  /** Los que han caído por el hueco pasan a ser premio. */
  private collect() {
    for (const body of [...this.bodies]) {
      if (body.position[1] > -14) continue;
      this.physics.remove(body);
      const id = body.kind.id as PlushId;
      this.prizes.push(id);
      this.score += body.kind.points;
      this.say(`¡${body.kind.title}!`, 3.2);
      this.ctx.play('levelUp');
      this.ctx.prize?.(id);
    }
  }

  private lastHum = 0;
  /** Zumbido del motor, a golpecitos. */
  private hum(isMoving: boolean) {
    if (!isMoving || this.time - this.lastHum < 0.09) return;
    this.lastHum = this.time;
    this.ctx.play('motor');
  }

  autopilot(): Input {
    if (this.phase !== 'aim') return IDLE_INPUT;
    const { trolley, swing } = this;
    if (!this.target || !this.bodies.includes(this.target)) {
      // El más alto de los que alcanza: es el que menos sujetan los demás.
      const worth = ({ position: [x, y, z] }: Body) =>
        y - 9 * Number(Math.abs(x) > REACH.x || Math.abs(z) > REACH.z) - 40 * Number(x < CHUTE.right + 4 && z > CHUTE.back - 4);
      this.target = [...this.bodies].sort((a, b) => worth(b) - worth(a))[0] ?? null;
    }
    const [x, , z] = this.target?.position ?? [0, 0, 0];
    const dx = Math.max(-REACH.x, Math.min(REACH.x, x)) - trolley.x - trolley.vx * 0.09;
    const dz = Math.max(-REACH.z, Math.min(REACH.z, z)) - trolley.z - trolley.vz * 0.09;
    const isStill = Math.hypot(swing.vx, swing.vz) < 2 && Math.hypot(swing.x, swing.z) < 0.4;
    const isThere = Math.abs(dx) < 0.6 && Math.abs(dz) < 0.6;
    return {
      ...IDLE_INPUT,
      left: dx < -0.6,
      right: dx > 0.6,
      up: dz < -0.6,
      down: dz > 0.6,
      tapped: isThere && isStill && this.clock > 1 ? ['action'] : [],
    };
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawClaw(ctx, this);
  }
}
