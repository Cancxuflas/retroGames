import { type Game, type GameContext, IDLE_INPUT, type Input } from '../../engine/types';
import { drawPinball } from './drawPinball';
import { type Ball, Physics } from './physics';
import { Rules } from './rules';
import { BUMPERS, CENTER_X, DRAIN_Y, LAMPS, type LampId, PLUNGER } from './table';

const BALLS = 3;
const SAVE_SECONDS = 14;
const BONUS_SECONDS = 2.8;
const MAX_LAUNCH = 92;
const TILT_WARNINGS = 3;
const STUCK_SECONDS = 4;

export type Phase = 'play' | 'bonus' | 'over';

export class Pinball implements Game {
  readonly physics = new Physics();
  readonly rules: Rules;
  isOver = false;

  phase: Phase = 'play';
  clock = 0;
  time = 0;
  ball = 1;
  pull = 0;
  saveTime = 0;
  tilted = false;
  lastBonus = 0;
  /** Destellos de cada elemento, de 1 a 0: los usa el dibujo. */
  readonly bumperFlash = BUMPERS.map(() => 0);
  readonly slingFlash = [0, 0];
  readonly standFlash = [0, 0];
  flashers = 0;
  spinnerAngle = 0;
  /** Sacudida de la mesa al empujarla. */
  shove = { x: 0, y: 0 };

  private spinnerSpeed = 0;
  private spinnerTurned = 0;
  private wasPulling = false;
  private wasPressed: [boolean, boolean] = [false, false];
  private nudges: number[] = [];
  private pendingBalls = 0;
  private serveDelay = 0;
  private dropsReset = 0;
  private readonly orbits = new Map<number, { side: number; time: number }>();

  constructor(private readonly ctx: GameContext) {
    this.rules = new Rules({
      play: ctx.play,
      resetDrops: () => (this.dropsReset = 0.7),
      startMultiball: () => (this.pendingBalls += 2),
      flash: (strength) => (this.flashers = Math.max(this.flashers, strength)),
    });
    this.serve();
  }

  get score() {
    return this.rules.score;
  }

  private serve() {
    this.phase = 'play';
    this.clock = 0;
    this.tilted = false;
    this.nudges = [];
    this.rules.startBall(this.ctx.random);
    this.saveTime = SAVE_SECONDS;
    this.physics.addBall();
  }

  update(dt: number, input: Input) {
    this.time += dt;
    this.clock += dt;
    this.fade(dt);
    if (this.isOver) return;

    if (this.phase === 'bonus') {
      const skip = input.tapped.length > 0 && this.clock > 0.6;
      if (this.clock > BONUS_SECONDS || skip) this.nextBall();
      return;
    }

    this.moveFlippers(input);
    this.movePlunger(dt, input);
    if (input.pressed === 'up' || input.tapped.includes('alt')) this.nudge();
    this.rules.update(dt);
    this.physics.step(dt, this.pull);
    this.handleEvents();
    this.updateMachinery(dt);
    this.checkDrain();
  }

  private fade(dt: number) {
    const fall = (value: number, speed: number) => Math.max(0, value - dt * speed);
    for (const list of [this.bumperFlash, this.slingFlash, this.standFlash]) {
      list.forEach((value, i) => (list[i] = fall(value, 5)));
    }
    this.flashers = fall(this.flashers, 0.7);
    this.shove.x *= 0.85;
    this.shove.y *= 0.85;
  }

  private moveFlippers(input: Input) {
    const pressed: [boolean, boolean] = [
      input.left && !this.tilted,
      input.right && !this.tilted,
    ];
    pressed.forEach((down, i) => {
      this.physics.flippers[i]!.pressed = down;
      if (down && !this.wasPressed[i]) {
        this.ctx.play('flipper');
        this.rules.rotateNova(i === 0 ? -1 : 1);
      }
    });
    this.wasPressed = pressed;
  }

  private movePlunger(dt: number, input: Input) {
    const waiting = this.physics.waiting;
    const pulling = input.action || input.down;
    if (pulling) this.pull = Math.min(1, this.pull + dt * 1.1);
    else if (this.wasPulling) {
      if (waiting) this.launch(waiting, this.pull);
      this.pull = 0;
    }
    this.wasPulling = pulling;
  }

  private launch(ball: Ball, power: number) {
    ball.y = PLUNGER.y + 0.55;
    // Una ligera imprecisión, como el muelle de verdad.
    ball.vy = (34 + power * (MAX_LAUNCH - 34)) * (0.985 + this.ctx.random() * 0.03);
    this.saveTime = Math.max(this.saveTime, SAVE_SECONDS);
    this.ctx.play('plunger');
  }

  private nudge() {
    if (this.tilted) return;
    const side = this.ctx.random() < 0.5 ? -1 : 1;
    this.physics.nudge(side * 7, 11);
    this.shove = { x: side * 0.5, y: 0.6 };
    this.ctx.play('block');
    this.nudges = [...this.nudges.filter((t) => this.time - t < 6), this.time];
    if (this.nudges.length > TILT_WARNINGS) {
      this.tilted = true;
      this.saveTime = 0;
      this.rules.message = { title: 'Falta', detail: 'Palas apagadas', seconds: 3 };
      this.ctx.play('lose');
    } else if (this.nudges.length === TILT_WARNINGS) {
      this.rules.message = { title: 'Cuidado', detail: 'No empujes más', seconds: 1.6 };
    }
  }

  private handleEvents() {
    for (const event of this.physics.events) {
      if (this.tilted && event.type !== 'saucer') continue;
      switch (event.type) {
        case 'hit':
          this.handleHit(event.target, event.index, event.ball, event.force);
          break;
        case 'sensor':
          this.handleSensor(event.id, event.ball);
          break;
        case 'rampDone':
          this.rules.ramp(event.index);
          break;
        case 'saucer':
          if (!this.tilted) this.rules.saucer();
          break;
      }
    }
  }

  private handleHit(target: string, index: number, ball: Ball, force: number) {
    switch (target) {
      case 'bumper':
        this.bumperFlash[index] = 1;
        // El rebote nunca es exactamente igual dos veces.
        ball.vx += (this.ctx.random() - 0.5) * 5;
        this.rules.bumper();
        break;
      case 'sling':
        this.slingFlash[index] = 1;
        ball.vy += (this.ctx.random() - 0.5) * 6;
        this.rules.sling();
        break;
      case 'drop':
        if (force < 5 || this.physics.dropsDown[index]) break;
        this.physics.dropsDown[index] = true;
        this.rules.drop();
        break;
      case 'stand':
        if (force < 4) break;
        this.standFlash[index] = 1;
        this.rules.stand(index);
        break;
      case 'wall':
        if (force > 30) this.ctx.play('bounce');
        break;
    }
  }

  private handleSensor(id: string, ball: Ball) {
    const index = Number(id.at(-1));
    if (id.startsWith('nova')) this.rules.novaLane(index);
    else if (id.startsWith('inlane')) this.rules.inlane();
    else if (id.startsWith('outlane')) {
      if (ball.vy < 0 && this.rules.outlane(index)) {
        ball.vx = 0;
        ball.vy = 74;
      }
    } else if (id === 'spinner') {
      this.spinnerSpeed = ball.vy * 0.55;
    } else if (id.startsWith('orbitLow') && ball.vy > 20) {
      this.orbits.set(ball.id, { side: index, time: this.time });
    } else if (id.startsWith('orbitTop')) {
      const entry = this.orbits.get(ball.id);
      if (entry && entry.side === index && this.time - entry.time < 1.5) this.rules.orbit();
      this.orbits.delete(ball.id);
    }
  }

  private updateMachinery(dt: number) {
    this.spinnerSpeed *= 1 - 1.1 * dt;
    if (Math.abs(this.spinnerSpeed) < 1.5) this.spinnerSpeed = 0;
    this.spinnerAngle += this.spinnerSpeed * dt;
    this.spinnerTurned += Math.abs(this.spinnerSpeed) * dt;
    while (this.spinnerTurned > Math.PI) {
      this.spinnerTurned -= Math.PI;
      if (!this.tilted) this.rules.spin();
    }

    if (this.dropsReset > 0 && (this.dropsReset -= dt) <= 0) {
      this.physics.dropsDown.fill(false);
      this.ctx.play('drop');
    }

    for (const ball of this.physics.balls) {
      if (ball.held !== null && ball.held > (this.rules.message ? 1.5 : 0.8)) {
        this.physics.eject(ball, 1.5 + this.ctx.random() * 5);
        this.ctx.play('sling');
      }
      // Como las máquinas reales, busca la bola si se queda quieta.
      const cradled = this.physics.flippers.some((flipper) => flipper.pressed);
      if (ball.still > STUCK_SECONDS && ball.x < 18.5 && !cradled) {
        ball.vx = (this.ctx.random() - 0.5) * 40;
        ball.vy = 25 + this.ctx.random() * 20;
        ball.still = 0;
      }
    }

    // Lanzamiento automático de las bolas del multibola o de las salvadas.
    this.serveDelay = Math.max(0, this.serveDelay - dt);
    if (this.pendingBalls > 0 && this.serveDelay === 0) {
      const laneFree = !this.physics.balls.some((ball) => ball.x > 18.5 && !ball.rail);
      if (laneFree) {
        this.pendingBalls--;
        this.serveDelay = 0.9;
        this.launch(this.physics.addBall(), 0.72 + this.ctx.random() * 0.2);
      }
    }
    if (!this.physics.waiting) this.saveTime = Math.max(0, this.saveTime - dt);
  }

  private checkDrain() {
    const { balls } = this.physics;
    const alive = balls.filter((ball) => ball.y > DRAIN_Y || ball.x > 18.5);
    const lost = balls.length - alive.length;
    if (lost === 0) return;
    this.physics.balls = alive;
    if (this.saveTime > 0 && !this.tilted) {
      this.pendingBalls += lost;
      this.rules.message = { title: 'Bola salvada', detail: 'Dispara otra vez', seconds: 1.8 };
      this.ctx.play('power');
      return;
    }
    this.ctx.play('drain');
    const inPlay = alive.length + this.pendingBalls;
    if (inPlay === 1 && this.rules.multiball) this.rules.endMultiball();
    if (inPlay > 0) return;
    if (this.rules.multiball) this.rules.endMultiball();
    this.lastBonus = this.tilted ? 0 : this.rules.collectBonus();
    this.physics.flippers.forEach((flipper) => (flipper.pressed = false));
    this.phase = 'bonus';
    this.clock = 0;
  }

  private nextBall() {
    if (this.rules.extraBalls > 0) this.rules.extraBalls--;
    else this.ball++;
    if (this.ball > BALLS) {
      this.ball = BALLS;
      this.phase = 'over';
      this.isOver = true;
      this.ctx.play('lose');
      return;
    }
    this.serve();
  }

  /** Brillo de una lámpara, de 0 a 1. */
  lampLevel(id: LampId): number {
    if (this.flashers > 0.25) {
      // En los grandes premios, toda la mesa parpadea por oleadas.
      const row = LAMPS.findIndex((lamp) => lamp.id === id);
      return Math.sin(this.time * 26 + row) > 0 ? 1 : 0.1;
    }
    if (this.tilted || this.phase !== 'play') return 0;
    const mode = this.rules.lamp(id, this.saveTime > 0);
    if (mode === 'off') return 0;
    if (mode === 'on') return 0.85;
    const speed = mode === 'fast' ? 5 : 1.8;
    return (this.time * speed) % 1 < 0.55 ? 1 : 0.06;
  }

  autopilot(): Input {
    if (this.phase === 'bonus') return IDLE_INPUT;
    if (this.physics.waiting) {
      const ready = this.pull > 0.62 + ((this.ball * 7) % 5) * 0.07;
      return { ...IDLE_INPUT, action: !ready };
    }
    let left = false;
    let right = false;
    for (const ball of this.physics.balls) {
      if (ball.rail || ball.held !== null || ball.x > 18.5) continue;
      const low = ball.y < 7.9 && ball.y > 4.4 && ball.vy < 12;
      const offset = ball.x - CENTER_X;
      // Espera a que la bola ruede hasta la mitad de la pala antes de golpear.
      if (low && offset < 0.2 && offset > -2.6) left = true;
      if (low && offset > -0.2 && offset < 2.6) right = true;
    }
    return { ...IDLE_INPUT, left, right };
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawPinball(ctx, this);
  }
}
