import { type Game, type GameContext, IDLE_INPUT, type Input } from '../../engine/types';
import { drawRacer } from './drawRacer';
import { buildTrack, FINISH, SEGMENT, type Segment, ZONE_SEGMENTS, ZONES } from './track';

export const MAX_SPEED = 12000;
const TURBO_SPEED = 15600;
const START_TIME = 50;
/** Segundos que añade cada punto de control; aprietan según avanza la carrera. */
const EXTRA_TIME = [40, 39, 38, 37] as const;
const RIVALS = 7;
const TRAFFIC_AHEAD = 330;
export const CAR_HALF = 0.15;

export type Phase = 'countdown' | 'race' | 'finish' | 'timeout';
export type CarKind = 'rival' | 'sedan' | 'van' | 'truck';

export interface Car {
  kind: CarKind;
  color: number;
  z: number;
  x: number;
  lane: number;
  speed: number;
  /** Fracción de la velocidad máxima a la que intenta rodar. */
  pace: number;
}

export interface Notice {
  text: string;
  color: string;
  time: number;
}

export class Racer implements Game {
  score = 0;
  isOver = false;
  ending: string | null = null;
  won = false;

  readonly track: Segment[] = buildTrack();
  readonly length = FINISH * SEGMENT;
  phase: Phase = 'countdown';
  clock = 0;
  time = 0;
  timeLeft = START_TIME;
  z = 0;
  x = 0;
  speed = 0;
  steer = 0;
  turbo = 0.4;
  boosting = false;
  braking = false;
  /** Sentido del derrape (-1 o 1), o 0 si las ruedas agarran. */
  drift = 0;
  drafting = false;
  spin = 0;
  shake = 0;
  heading = 0;
  zone = 0;
  position = RIVALS + 1;
  notice: Notice | null = null;
  cars: Car[] = [];

  private driftTime = 0;
  private streak = 0;
  private streakTime = 0;
  private skidTimer = 0;
  private distanceScore = 0;

  constructor(private readonly ctx: GameContext) {
    for (let i = 0; i < RIVALS; i++) {
      const lane = i % 2 ? 0.45 : -0.45;
      this.cars.push({
        kind: 'rival',
        color: i,
        z: (4 + i * 5) * SEGMENT,
        x: lane,
        lane,
        speed: 0,
        pace: 0.85 + i * 0.018,
      });
    }
    while (this.cars.length < RIVALS + ZONES[0]!.traffic) {
      this.cars.push(this.spawnTraffic(60 + ctx.random() * TRAFFIC_AHEAD));
    }
  }

  segmentAt(z: number): Segment {
    const index = Math.floor(z / SEGMENT);
    return this.track[Math.min(this.track.length - 1, Math.max(0, index))]!;
  }

  get speedRatio() {
    return this.speed / MAX_SPEED;
  }

  private spawnTraffic(ahead: number): Car {
    const { random } = this.ctx;
    const roll = random();
    const lane = [-0.66, 0, 0.66][Math.floor(random() * 3)]!;
    return {
      kind: roll < 0.6 ? 'sedan' : roll < 0.82 ? 'van' : 'truck',
      color: Math.floor(random() * 5),
      z: this.z + ahead * SEGMENT,
      x: lane,
      lane,
      speed: MAX_SPEED * 0.4,
      pace: 0.34 + random() * 0.2,
    };
  }

  private say(text: string, color: string, time = 1.3) {
    this.notice = { text, color, time };
  }

  update(dt: number, input: Input) {
    this.time += dt;
    this.clock += dt;
    this.shake *= 0.9;
    if (this.notice && (this.notice.time -= dt) <= 0) this.notice = null;
    if (this.isOver) return;

    if (this.phase === 'countdown') {
      const before = Math.floor(this.clock - dt);
      if (Math.floor(this.clock) !== before) this.ctx.play(this.clock >= 3 ? 'bell' : 'bounce');
      if (this.clock >= 3) {
        this.phase = 'race';
        this.clock = 0;
        this.say('¡Ya!', '#5dff9b', 0.9);
      }
      return;
    }

    const racing = this.phase === 'race';
    this.drive(dt, racing ? input : IDLE_INPUT, racing);
    this.moveCars(dt);
    if (racing) {
      this.meetCars(dt);
      this.updateProgress(dt);
    } else if (this.clock > 2.6) {
      this.isOver = true;
    }
  }

  private drive(dt: number, input: Input, racing: boolean) {
    const segment = this.segmentAt(this.z);
    const ratio = this.speedRatio;
    const wheel = Number(input.right) - Number(input.left);
    this.braking = input.down || input.alt;
    this.spin = Math.max(0, this.spin - dt);
    const control = this.spin > 0 ? 0.25 : 1;
    this.steer += (wheel - this.steer) * Math.min(1, dt * 11);

    this.updateDrift(dt, wheel, ratio);
    const grip = this.drift ? 1.28 : 1;
    const slide = this.drift ? 0.15 : 0.3;
    const lateral = dt * 2 * Math.min(1.12, ratio);
    this.x += lateral * (this.steer * grip * control - segment.curve * slide * Math.min(1.1, ratio));
    this.heading += segment.curve * ratio * dt;

    const offRoad = Math.abs(this.x) > 1;
    this.boosting = racing && input.action && this.turbo > 0 && !offRoad && this.spin === 0;
    if (input.tapped.includes('action') && this.boosting) this.ctx.play('turbo');
    if (this.boosting) this.turbo = Math.max(0, this.turbo - dt * 0.34);

    const top = this.boosting ? TURBO_SPEED : MAX_SPEED * (this.drafting ? 1.07 : 1);
    if (!racing) this.speed -= MAX_SPEED * 0.42 * dt;
    else if (this.braking && !this.drift) this.speed -= MAX_SPEED * 0.75 * dt;
    else if (this.speed < top) {
      // Acelera con fuerza al salir y le cuesta arañar los últimos km/h.
      const pull = this.boosting ? 0.55 : 0.34 * (1.15 - Math.min(1, ratio) * 0.8);
      this.speed = Math.min(top, this.speed + MAX_SPEED * pull * dt);
    } else this.speed = Math.max(top, this.speed - MAX_SPEED * 0.3 * dt);
    if (this.drift) this.speed -= MAX_SPEED * 0.1 * dt;
    if (offRoad && this.speed > MAX_SPEED * 0.32) {
      this.speed -= MAX_SPEED * 0.85 * dt;
      this.shake = Math.max(this.shake, 3 * ratio);
    }
    this.speed = Math.max(0, this.speed);
    this.x = Math.min(2.1, Math.max(-2.1, this.x));
    this.z = this.z + this.speed * dt;
    if (offRoad && racing) this.hitProps();
  }

  /** Frenar un instante mientras se gira a fondo hace derrapar y carga el turbo. */
  private updateDrift(dt: number, wheel: number, ratio: number) {
    if (this.drift === 0) {
      if (this.braking && wheel !== 0 && ratio > 0.55 && this.spin === 0) {
        this.drift = wheel;
        this.driftTime = 0;
      }
      return;
    }
    this.driftTime += dt;
    this.turbo = Math.min(1, this.turbo + dt * 0.2);
    this.skidTimer -= dt;
    if (this.skidTimer <= 0) {
      this.skidTimer = 0.14;
      this.ctx.play('skid');
    }
    if (wheel !== this.drift || ratio < 0.4 || Math.abs(this.x) > 1.1) {
      if (this.driftTime > 0.8) {
        this.score += Math.round(this.driftTime * 200);
        this.say('¡Buen derrape!', '#ffd84d');
      }
      this.drift = 0;
    }
  }

  private hitProps() {
    const ahead = this.segmentAt(this.z + SEGMENT * 4.6);
    const prop = ahead.props.find(
      (p) => p.kind !== 'gantry' && p.kind !== 'ring' && Math.abs(p.x - this.x) < 0.3,
    );
    if (!prop || this.speedRatio < 0.3) return;
    this.crash(0.12);
    this.x -= Math.sign(this.x) * 0.45;
    this.spin = 0.9;
  }

  private crash(remaining: number) {
    this.speed = Math.min(this.speed, MAX_SPEED * remaining);
    this.shake = 16;
    this.streak = 0;
    this.drift = 0;
    this.ctx.play('explode');
  }

  private moveCars(dt: number) {
    for (const car of this.cars) {
      const segment = this.segmentAt(car.z);
      let target = car.pace * MAX_SPEED;
      if (car.kind === 'rival') {
        // Goma elástica suave: nadie se escapa del todo ni se queda atrás.
        const lead = (car.z - this.z) / SEGMENT;
        target *= 1 + Math.max(-0.1, Math.min(0.06, -lead / 1500));
        target *= 1 - Math.min(0.12, Math.abs(segment.curve) * 0.018);
        this.dodge(car);
      }
      const step = MAX_SPEED * 0.26 * dt;
      car.speed += Math.max(-step * 2, Math.min(step, target - car.speed));
      car.z += car.speed * dt;
      car.x += Math.max(-dt * 0.9, Math.min(dt * 0.9, car.lane - car.x));
    }
    const wanted = RIVALS + ZONES[this.zone]!.traffic;
    this.cars = this.cars.filter((car) => car.kind === 'rival' || car.z > this.z - SEGMENT * 30);
    while (this.cars.length < wanted && this.phase === 'race') {
      this.cars.push(this.spawnTraffic(230 + this.ctx.random() * (TRAFFIC_AHEAD - 230)));
    }
  }

  private dodge(car: Car) {
    const blocker = this.cars.find(
      (other) =>
        other !== car &&
        other.speed < car.speed &&
        other.z > car.z &&
        other.z - car.z < SEGMENT * 14 &&
        Math.abs(other.x - car.lane) < 0.36,
    );
    if (blocker) car.lane = blocker.x > 0 ? blocker.x - 0.62 : blocker.x + 0.62;
  }

  private meetCars(dt: number) {
    // El coche del jugador se ve un poco por delante de la cámara.
    const front = this.z + SEGMENT * 4.6;
    this.drafting = false;
    this.streakTime -= dt;
    if (this.streakTime <= 0) this.streak = 0;

    for (const car of this.cars) {
      const gap = car.z - front;
      const side = Math.abs(car.x - this.x);
      const closing = this.speed - car.speed;
      if (gap > 0 && gap < SEGMENT * 12 && side < 0.22 && this.speedRatio > 0.6) {
        this.drafting = true;
        this.turbo = Math.min(1, this.turbo + dt * 0.16);
      }
      if (side < CAR_HALF * 1.75 && gap > -SEGMENT * 0.6 && gap < SEGMENT * 0.9 && closing > 0) {
        const hard = closing > MAX_SPEED * 0.3;
        this.crash(Math.max(0.1, (car.speed / MAX_SPEED) * (hard ? 0.6 : 0.9)));
        car.speed = Math.min(MAX_SPEED, car.speed * 1.15);
        car.z += SEGMENT * 1.2;
        if (hard) this.spin = 0.5;
        return;
      }
      const passed = gap <= 0 && gap + closing * dt > 0;
      if (passed && side < 0.5 && closing > MAX_SPEED * 0.12) {
        this.streak++;
        this.streakTime = 4;
        this.turbo = Math.min(1, this.turbo + 0.1);
        const points = 250 * Math.min(8, this.streak);
        this.score += points;
        this.say(`¡Por los pelos! +${points}`, '#4df0ff');
        this.ctx.play('pass');
      }
    }
  }

  private updateProgress(dt: number) {
    this.distanceScore += (this.speed * dt) / 100;
    const whole = Math.floor(this.distanceScore);
    this.score += whole;
    this.distanceScore -= whole;

    const position = 1 + this.cars.filter((c) => c.kind === 'rival' && c.z > this.z).length;
    if (position < this.position) this.score += 500 * (this.position - position);
    this.position = position;

    const before = Math.ceil(this.timeLeft);
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft < 10 && Math.ceil(this.timeLeft) !== before) this.ctx.play('bounce');

    const zone = Math.min(ZONES.length - 1, Math.floor(this.z / SEGMENT / ZONE_SEGMENTS));
    if (zone > this.zone) {
      this.zone = zone;
      const extra = EXTRA_TIME[zone - 1]!;
      this.timeLeft += extra;
      this.score += 2000;
      this.say(`Punto de control: +${extra} s`, '#5dff9b', 2.2);
      this.ctx.play('levelUp');
    }

    if (this.z >= this.length) {
      this.phase = 'finish';
      this.clock = 0;
      this.score += Math.round(this.timeLeft * 200) + (RIVALS + 1 - this.position) * 3000;
      this.won = this.position === 1;
      this.ending = this.won ? '¡Has ganado la carrera!' : `Has llegado en el puesto ${this.position}`;
      this.say(this.position === 1 ? '¡Victoria!' : '¡Meta!', '#ffd84d', 3);
      this.ctx.play('levelUp');
    } else if (this.timeLeft === 0) {
      this.phase = 'timeout';
      this.clock = 0;
      this.say('Sin tiempo', '#ff5a4d', 3);
      this.ctx.play('lose');
    }
  }

  autopilot(): Input {
    const front = this.z + SEGMENT * 4;
    const curve = this.segmentAt(this.z + SEGMENT * 12).curve;
    // Busca el carril con el hueco más largo, con preferencia por el actual.
    let best = 0;
    let bestCost = Number.POSITIVE_INFINITY;
    for (const lane of [-0.7, -0.35, 0, 0.35, 0.7]) {
      let cost = Math.abs(lane - this.x) * 6 + Math.abs(lane);
      for (const car of this.cars) {
        const gap = (car.z - front) / SEGMENT;
        if (gap < -1 || gap > 34 || car.speed > this.speed) continue;
        if (Math.abs(car.x - lane) < 0.36) cost += 40 - gap;
      }
      if (cost < bestCost) {
        bestCost = cost;
        best = lane;
      }
    }
    const aim = best + curve * 0.05;
    const left = this.x > aim + 0.05;
    const right = this.x < aim - 0.05;
    const tight = Math.abs(curve) > 3.3 && this.speedRatio > 0.86;
    return {
      ...IDLE_INPUT,
      left,
      right,
      down: tight,
      action: this.turbo > 0.25 && Math.abs(curve) < 2 && bestCost < 20,
    };
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawRacer(ctx, this);
  }
}
