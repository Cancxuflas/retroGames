import { floorHeight, leap, type Place, PLACES, route } from './places';
import type { Activity, Motion } from './pose';
import type { V } from './vec';

export type CatSound = 'meow' | 'purr';

interface World {
  random: () => number;
  play: (sound: CatSound) => void;
}

type Step =
  | { kind: 'stay'; activity: Activity; seconds: number; yaw?: number }
  | { kind: 'walk'; to: readonly [number, number] }
  | { kind: 'leap'; to: V };

const SPEED = 0.5;
/** Metros que avanza en una zancada; casa con el recorrido de las patas. */
const STRIDE = 0.325;
const TURN = 5;
const LEAP_SECONDS = 0.55;
/** Lo que dura el gusto de una caricia. */
export const PURR_SECONDS = 2.8;
const WINDOW_YAW = Math.PI + 0.35;

const SECONDS: Partial<Record<Activity, readonly [number, number]>> = {
  sit: [8, 15],
  loaf: [14, 28],
  sleep: [28, 55],
  groom: [8, 14],
  window: [16, 30],
};

/** Giro más corto de un rumbo a otro. */
export const turnTo = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/**
 * Lo que Derek decide y dónde está. No sabe nada de cómo se dibuja: se le da tiempo,
 * se le acaricia o se le enciende la luz, y se le lee el estado.
 */
export class Brain {
  activity: Activity = 'sit';
  /** Segundos que lleva haciendo lo mismo. */
  clock = 0;
  gait = 0;
  position: V;
  yaw: number;
  /** Segundos de gusto que le quedan tras la última caricia. */
  petted = 0;
  /** Segundos que seguirá con los ojos como platos. */
  alert = 0;
  place: Place = PLACES[0]!;
  private steps: Step[] = [];
  private origin: V | null = null;
  private restsLeft = 2;
  private patience: number;
  private sincePet = 0;

  constructor(
    private readonly world: World,
    /** Con movimiento reducido se queda en su sitio. */
    private readonly calm = false,
  ) {
    this.position = [...this.place.at];
    this.yaw = this.place.yaw;
    this.patience = this.newPatience();
    this.steps = [{ kind: 'stay', activity: 'sit', seconds: 9 }];
  }

  /** Lo que necesita saber quien lo dibuja para colocarle el cuerpo. */
  get motion(): Motion {
    return { activity: this.activity, clock: this.clock, gait: this.gait, petted: this.petted > 0 };
  }

  get isLeaping() {
    return this.activity === 'jump';
  }

  /** Cuánto abre los ojos, de 0 a 1. */
  get eyes() {
    if (this.petted > 0) return 0.28;
    if (this.alert > 0) return 1;
    if (this.activity === 'sleep') return 0;
    if (this.activity === 'groom') return 0.25;
    // Tumbado se va amodorrando.
    if (this.activity === 'loaf') return Math.max(0.35, 0.95 - this.clock * 0.05);
    return 0.95;
  }

  update(dt: number) {
    this.clock += dt;
    this.alert = Math.max(0, this.alert - dt);
    this.sincePet += dt;
    if (this.sincePet > 25) this.patience = Math.max(this.patience, 3);
    if (this.petted > 0) {
      this.petted = Math.max(0, this.petted - dt);
      if (!this.isLeaping) return;
    }
    if (!this.steps.length) this.plan();
    const step = this.steps[0]!;
    if (this[step.kind](step as never, dt)) {
      this.steps.shift();
      this.origin = null;
    }
  }

  /** Devuelve cómo se lo toma: si se cansa protesta y, si puede moverse, se marcha. */
  pet(): 'purrs' | 'tires' | 'leaves' | 'busy' {
    // En pleno salto no se le puede tocar.
    if (this.isLeaping || this.activity === 'crouch') return 'busy';
    this.sincePet = 0;
    this.patience--;
    if (this.patience <= 0) {
      this.patience = this.newPatience();
      this.petted = 0;
      this.world.play('meow');
      if (this.calm) return 'tires';
      if (this.activity !== 'walk') this.leave(false);
      return 'leaves';
    }
    this.petted = PURR_SECONDS;
    this.world.play('purr');
    if (this.world.random() < 0.2) this.world.play('meow');
    if (this.activity === 'walk') this.set('stand');
    if (this.activity === 'sleep') this.settle('loaf', 12);
    return 'purrs';
  }

  /** Han encendido una luz: si dormía, se despierta y mira a ver qué pasa. */
  dazzle() {
    this.alert = 3;
    if (this.activity === 'sleep') this.settle('loaf', 10);
  }

  private newPatience() {
    return 3 + Math.floor(this.world.random() * 4);
  }

  private set(activity: Activity) {
    if (this.activity === activity) return;
    this.activity = activity;
    this.clock = 0;
  }

  /** Cambia de postura sin moverse del sitio. */
  private settle(activity: Activity, seconds: number) {
    this.steps = [{ kind: 'stay', activity, seconds }];
    this.set(activity);
  }

  private plan() {
    if (!this.calm && this.restsLeft-- <= 0) return this.leave(true);
    const options = Object.entries(this.place.rests).filter(
      // Repetir lo que acaba de hacer no se notaría.
      ([rest]) => rest !== this.activity && !(this.calm && rest === 'groom'),
    ) as [Activity, number][];
    let pick = this.world.random() * options.reduce((sum, [, weight]) => sum + weight, 0);
    const [activity] = options.find(([, weight]) => (pick -= weight) < 0) ?? options[0]!;
    const [min, max] = SECONDS[activity]!;
    this.steps.push({
      kind: 'stay',
      activity,
      seconds: min + this.world.random() * (max - min),
      yaw: activity === 'window' ? WINDOW_YAW : this.place.yaw,
    });
  }

  private leave(stretching: boolean) {
    const from = this.place;
    const others = PLACES.filter((place) => place !== from);
    const to = others[Math.floor(this.world.random() * others.length)]!;
    this.steps = stretching ? [{ kind: 'stay', activity: 'stretch', seconds: 2.4 }] : [];
    const isRaised = (place: Place) => place.at[1] > 0.1;
    const jump = (a: V, b: V) => {
      const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
      this.steps.push({ kind: 'stay', activity: 'crouch', seconds: 0.7, yaw }, { kind: 'leap', to: b });
    };
    const ground = ({ door: [x, z] }: Place): V => [x, floorHeight(x, z), z];
    if (isRaised(from)) jump(from.at, ground(from));
    for (const point of route(from.door, to.door)) this.steps.push({ kind: 'walk', to: point });
    if (isRaised(to)) jump(ground(to), to.at);
    this.steps.push({ kind: 'stay', activity: 'sit', seconds: 2, yaw: to.yaw });
    this.place = to;
    this.restsLeft = 1 + Math.floor(this.world.random() * 2);
  }

  /** Gira hacia un rumbo; devuelve lo que falta. */
  private turn(yaw: number, dt: number) {
    const gap = turnTo(this.yaw, yaw);
    this.yaw += Math.sign(gap) * Math.min(Math.abs(gap), TURN * dt * Math.min(1, 0.25 + Math.abs(gap)));
    return Math.abs(gap);
  }

  private stay(step: Extract<Step, { kind: 'stay' }>, dt: number) {
    this.set(step.activity);
    if (step.yaw !== undefined) this.turn(step.yaw, dt);
    step.seconds -= dt;
    return step.seconds <= 0;
  }

  private walk({ to: [x, z] }: Extract<Step, { kind: 'walk' }>, dt: number) {
    this.set('walk');
    const dx = x - this.position[0];
    const dz = z - this.position[2];
    const left = Math.hypot(dx, dz);
    const gap = left > 0.01 ? this.turn(Math.atan2(dx, dz), dt) : 0;
    // Primero se encara y luego avanza; girar en el sitio también mueve las patas.
    const advance = Math.min(left, SPEED * dt * Math.max(0, 1 - gap / 0.7));
    if (left > 0) {
      this.position[0] += (dx / left) * advance;
      this.position[2] += (dz / left) * advance;
    }
    const ground = floorHeight(this.position[0], this.position[2]);
    this.position[1] += (ground - this.position[1]) * Math.min(1, dt * 12);
    this.gait += Math.max(advance, Math.min(gap, 1) * 0.2 * dt) / STRIDE;
    return left - advance < 0.01;
  }

  private leap({ to }: Extract<Step, { kind: 'leap' }>) {
    if (!this.origin) {
      this.origin = [...this.position];
      this.set('jump');
      this.clock = 0;
    }
    const t = Math.min(1, this.clock / LEAP_SECONDS);
    this.position = leap(this.origin, to, t);
    return t >= 1;
  }
}
