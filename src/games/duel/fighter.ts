import type { SoundName } from '../../engine/types';
import { type Move, type MoveId, moveLength, MOVES } from './moves';
import { blend, type Pose, type PoseName, POSES } from './poses';
import type { Character } from './roster';

export const WORLD_WIDTH = 940;
/** Ancho del ring que abarca la cámara. */
export const VIEW_WIDTH = 512;
export const MAX_METER = 100;
const EDGE = 44;
const GRAVITY = 0.62;
const JUMP = 12.4;
const BUFFER_FRAMES = 7;
const MOTION_FRAMES = 24;

export type AttackButton = 'punch' | 'kick' | 'special';

/** Órdenes de un fotograma, vengan del jugador o de la máquina. */
export interface Command {
  /** Dirección absoluta en pantalla: -1 izquierda, 1 derecha. */
  x: -1 | 0 | 1;
  up: boolean;
  down: boolean;
  tap: AttackButton | null;
}
export const NO_COMMAND: Command = { x: 0, up: false, down: false, tap: null };

type State = 'free' | 'air' | 'attack' | 'hit' | 'block' | 'fall' | 'down' | 'win' | 'dizzy';

export interface Impact {
  blocked: boolean;
  damage: number;
}

export class Fighter {
  health: number;
  /** Vida que muestra la parte clara de la barra; baja con retraso. */
  shownHealth: number;
  meter = 0;
  y = 0;
  vx = 0;
  vy = 0;
  state: State = 'free';
  /** Fotogramas en el estado actual. */
  frame = 0;
  moveId: MoveId | null = null;
  /** Cambia con cada golpe: la IA lo usa para reaccionar una vez a cada uno. */
  serial = 0;
  connected = false;
  crouching = false;
  combo = 0;
  flash = 0;
  pose: Pose = POSES.idle;
  trail: { x: number; y: number; pose: Pose }[] = [];

  private stun = 0;
  private hitsLanded = 0;
  private motionBonus = 1;
  private buffer: { tap: AttackButton; age: number } | null = null;
  private history: { forward: boolean; back: boolean; down: boolean; age: number }[] = [];
  private walkPhase = 0;
  private hitPose: PoseName = 'hitHigh';
  private walking = 0;
  private command: Command = NO_COMMAND;

  constructor(
    readonly character: Character,
    public x: number,
    public facing: 1 | -1,
    private readonly play: (sound: SoundName) => void,
    /** Multiplica su daño: suaviza los primeros combates. */
    private readonly strength = 1,
  ) {
    this.health = this.shownHealth = character.health;
  }

  get move(): Move | null {
    return this.moveId ? MOVES[this.moveId] : null;
  }

  get grounded() {
    return this.y <= 0;
  }

  get bodyTop() {
    return (this.crouching && this.grounded ? 88 : 128) * this.character.scale;
  }

  get isVulnerable() {
    if (this.state === 'fall' || this.state === 'down' || this.state === 'win') return false;
    // Los primeros instantes del gancho atraviesan los ataques.
    return !(this.moveId === 'rising' && this.frame < 9);
  }

  get isHelpless() {
    return this.state === 'hit' || this.state === 'fall' || this.state === 'down';
  }

  /** Guarda la pulsación y la dirección aunque el juego esté en pausa de impacto. */
  listen(command: Command) {
    this.command = command;
    if (this.buffer && ++this.buffer.age > BUFFER_FRAMES) this.buffer = null;
    if (command.tap) this.buffer = { tap: command.tap, age: 0 };

    const forward = command.x === this.facing;
    const back = command.x === -this.facing;
    for (const entry of this.history) entry.age++;
    const last = this.history.at(-1);
    if (last && last.forward === forward && last.back === back && last.down === command.down) {
      last.age = 0;
    } else {
      this.history.push({ forward, back, down: command.down, age: 0 });
    }
    this.history = this.history.filter((entry) => entry.age <= MOTION_FRAMES);
  }

  update(foe: Fighter) {
    this.frame++;
    if (this.flash > 0) this.flash--;
    if (this.shownHealth > this.health && !this.isHelpless) {
      this.shownHealth = Math.max(this.health, this.shownHealth - 0.8);
    }

    switch (this.state) {
      case 'free':
        this.combo = 0;
        this.updateFree(foe);
        break;
      case 'air':
        if (this.buffer) this.attackInAir();
        break;
      case 'attack':
        this.updateAttack(foe);
        break;
      case 'hit':
      case 'block':
        if (this.frame >= this.stun) this.enter('free');
        break;
      case 'fall':
        break;
      case 'down':
        if (this.health > 0 && this.frame > 34) this.enter('free');
        break;
    }
    this.moveBody();
    this.animate();
  }

  private enter(state: State) {
    this.state = state;
    this.frame = 0;
    this.moveId = null;
    this.connected = false;
  }

  private updateFree(foe: Fighter) {
    this.facing = foe.x >= this.x ? 1 : -1;
    const { x, up, down } = this.command;
    this.crouching = down;
    if (this.buffer) {
      const chosen = this.chooseMove(foe);
      this.buffer = null;
      this.start(chosen);
      return;
    }
    if (up) {
      this.enter('air');
      this.crouching = false;
      this.vy = JUMP;
      this.vx = x * (this.character.speed + 0.9);
      this.play('swing');
      return;
    }
    const pace = x === this.facing ? 1 : 0.78;
    this.walking = down ? 0 : x * this.facing;
    this.vx = down ? 0 : x * this.character.speed * pace;
  }

  private chooseMove(foe: Fighter): MoveId {
    const { tap } = this.buffer!;
    const { x, down } = this.command;
    const forward = x === this.facing;
    this.motionBonus = 1;

    if (tap === 'special') {
      if (down) return 'rising';
      if (forward) return 'rush';
      return this.meter >= MAX_METER ? 'super' : 'shot';
    }
    const motion = this.readMotion();
    if (motion) {
      // Hacer el movimiento a mano se premia con más daño que el atajo.
      this.motionBonus = 1.2;
      this.history = [];
      if (motion === 'dragon' && tap === 'punch') return 'rising';
      if (motion === 'quarter') return tap === 'punch' ? 'shot' : 'rush';
      this.motionBonus = 1;
    }
    if (down) return tap === 'punch' ? 'crouchPunch' : 'sweep';
    if (tap === 'kick') return 'kick';
    const close = Math.abs(foe.x - this.x) < MOVES.throw.reach;
    if (x !== 0 && close && foe.grounded && !foe.isHelpless && foe.state !== 'block') return 'throw';
    return forward ? 'heavy' : 'punch';
  }

  /** Reconoce ↓→ (cuarto de luna) y →↓↘ (gancho) en las últimas direcciones. */
  private readMotion(): 'quarter' | 'dragon' | null {
    const steps = this.history;
    const last = steps.at(-1);
    if (!last?.forward) return null;
    if (last.down) {
      const down = steps.findLastIndex((s) => s.down && !s.forward && !s.back);
      const isDragon = down > 0 && steps.slice(0, down).some((s) => s.forward && !s.down);
      return isDragon ? 'dragon' : null;
    }
    return steps.slice(0, -1).some((s) => s.down && !s.back) ? 'quarter' : null;
  }

  private attackInAir() {
    const { tap } = this.buffer!;
    this.buffer = null;
    if (tap !== 'special') this.start(tap === 'punch' ? 'airPunch' : 'airKick');
  }

  start(id: MoveId) {
    this.enter('attack');
    this.moveId = id;
    this.serial++;
    this.hitsLanded = 0;
    if (this.grounded) this.vx = 0;
    if (id === 'super') this.meter = 0;
    this.play(MOVES[id].special ? 'special' : 'swing');
  }

  private updateAttack(foe: Fighter) {
    const id = this.moveId!;
    const move = MOVES[id];
    if (id === 'heavy' && this.frame === move.startup - 2) this.vx = this.facing * 3;
    if (id === 'rush' && this.isActive) this.vx = this.facing * (this.connected ? 2 : 7.4);
    if (id === 'super' && this.isActive) this.vx = this.facing * 3.2;
    if (id === 'rising' && this.frame === move.startup) {
      this.vy = 10.2;
      this.vx = this.facing * 2.6;
    }

    // Un golpe normal que conecta se puede encadenar con otro mayor o con un especial.
    if (this.connected && this.buffer && this.grounded && !move.special && id !== 'throw') {
      const next = this.chooseMove(foe);
      const chains = id === 'punch' || id === 'crouchPunch';
      if (MOVES[next].special || (chains && next !== id && next !== 'throw')) {
        this.buffer = null;
        this.start(next);
        return;
      }
    }
    if (this.frame >= moveLength(move) && this.grounded) this.enter('free');
  }

  get isActive() {
    const { move } = this;
    return (
      this.state === 'attack' &&
      move !== null &&
      this.frame >= move.startup &&
      this.frame < move.startup + move.active
    );
  }

  /** El golpe toca al rival en este fotograma y aún no había contado. */
  reaches(foe: Fighter): boolean {
    const { move } = this;
    if (!move || move.reach === 0 || !this.isActive || !foe.isVulnerable) return false;
    const hits = move.hits ?? 1;
    if (this.hitsLanded >= hits) return false;
    if (hits > 1 && this.frame < move.startup + (this.hitsLanded * move.active) / hits) return false;
    if (this.moveId === 'throw' && !foe.grounded) return false;
    const { scale } = this.character;
    const ahead = (foe.x - this.x) * this.facing;
    const low = this.y + move.bottom * scale;
    const high = this.y + move.top * scale;
    return (
      ahead > -18 && ahead < move.reach * scale + 22 && high > foe.y && low < foe.y + foe.bodyTop
    );
  }

  /** Datos del golpe actual, con el empujón final en el último impacto del súper. */
  landHit(): { move: Move; damage: number } {
    const move = this.move!;
    this.hitsLanded++;
    this.connected = true;
    const finisher = this.moveId === 'super' && this.hitsLanded === move.hits;
    return {
      move: finisher ? { ...move, knockdown: true, push: 8 } : move,
      damage: move.damage * this.character.power * this.strength * this.motionBonus,
    };
  }

  get shotDamage() {
    return MOVES.shot.damage * this.character.power * this.strength * this.motionBonus;
  }

  private canBlock(move: Move, from: number): boolean {
    if (move.guard === 'none' || !this.grounded) return false;
    if (this.state !== 'free' && this.state !== 'block') return false;
    const away = this.x < from ? -1 : 1;
    if (this.command.x !== away) return false;
    if (move.guard === 'low') return this.command.down;
    if (move.guard === 'high') return !this.command.down;
    return true;
  }

  receive(move: Move, damage: number, from: number): Impact {
    const direction = this.x < from ? -1 : 1;
    if (this.canBlock(move, from)) {
      this.crouching = this.command.down;
      this.enter('block');
      this.stun = move.blockStun;
      this.vx = direction * move.push * 0.9;
      const chip = move.special ? Math.min(damage * 0.15, Math.max(0, this.health - 1)) : 0;
      this.health -= chip;
      this.shownHealth = Math.max(this.health, this.shownHealth - chip);
      this.meter = Math.min(MAX_METER, this.meter + 2);
      return { blocked: true, damage: chip };
    }

    this.combo++;
    // Los combos largos restan cada vez menos para que ninguno sea definitivo.
    const scaled = damage * Math.max(0.4, 1 - (this.combo - 1) * 0.12);
    this.health = Math.max(0, this.health - scaled);
    this.meter = Math.min(MAX_METER, this.meter + scaled * 0.6);
    this.flash = 5;
    const airborne = !this.grounded;
    this.hitPose = move.bottom < 60 && !airborne ? 'hitLow' : 'hitHigh';
    this.facing = direction === 1 ? -1 : 1;
    if (move.knockdown || airborne || this.health === 0) {
      this.enter('fall');
      this.vx = direction * Math.max(3.4, move.push * 0.8);
      this.vy = this.health === 0 ? 8.5 : 6.5;
      this.y = Math.max(this.y, 1);
    } else {
      this.enter('hit');
      this.stun = move.hitStun;
      this.vx = direction * move.push;
    }
    return { blocked: false, damage: scaled };
  }

  gainMeter(amount: number) {
    this.meter = Math.min(MAX_METER, this.meter + amount);
  }

  finish(state: 'win' | 'dizzy') {
    this.enter(state);
    this.crouching = false;
    this.vx = 0;
  }

  private moveBody() {
    this.x = Math.min(WORLD_WIDTH - EDGE, Math.max(EDGE, this.x + this.vx));
    if (this.y > 0 || this.vy > 0) {
      this.y += this.vy;
      this.vy -= GRAVITY;
      if (this.y <= 0) this.land();
    } else if (this.state !== 'free') {
      this.vx *= 0.84;
    }
  }

  private land() {
    this.y = 0;
    this.vy = 0;
    if (this.state === 'air') this.enter('free');
    else if (this.state === 'fall') {
      this.enter('down');
      this.play('block');
    } else if (this.state === 'attack' && !this.move!.special) this.enter('free');
    else this.vx = 0;
  }

  private targetPose(): [PoseName, number] {
    switch (this.state) {
      case 'hit':
        return [this.hitPose, 0.45];
      case 'block':
        return [this.crouching ? 'crouchGuard' : 'guard', 0.5];
      case 'fall':
        return ['falling', 0.2];
      case 'down':
        return this.health > 0 && this.frame > 18 ? ['crouch', 0.16] : ['lying', 0.3];
      case 'win':
        return ['win', 0.14];
      case 'dizzy':
        return ['dizzy', 0.12];
      case 'air':
        return ['jump', 0.24];
      case 'attack':
        return this.attackPose();
      case 'free':
        return [this.crouching ? 'crouch' : 'idle', 0.26];
    }
  }

  private attackPose(): [PoseName, number] {
    const id = this.moveId!;
    const move = MOVES[id];
    const wind = this.frame < move.startup - 2;
    if (this.frame > move.startup + move.active + 5) {
      const low = id === 'crouchPunch' || id === 'sweep';
      return [this.grounded ? (low ? 'crouch' : 'idle') : 'jump', 0.2];
    }
    switch (id) {
      case 'punch':
        return [wind ? 'punchWind' : 'punch', 0.6];
      case 'heavy':
        return [wind ? 'heavyWind' : 'heavy', wind ? 0.35 : 0.65];
      case 'kick':
        return [wind ? 'kickWind' : 'kick', 0.55];
      case 'crouchPunch':
        return [wind ? 'crouch' : 'crouchPunch', 0.6];
      case 'sweep':
        return [wind ? 'sweepWind' : 'sweep', 0.5];
      case 'airPunch':
      case 'airKick':
        return [id, 0.5];
      case 'throw':
        return [this.connected ? 'toss' : 'grab', 0.45];
      case 'shot':
        return [wind ? 'shotWind' : 'shot', wind ? 0.25 : 0.6];
      case 'rising':
        return [wind ? 'risingWind' : 'rising', 0.6];
      case 'rush':
        return [wind ? 'kickWind' : 'rush', wind ? 0.3 : 0.55];
      case 'super': {
        if (wind) return ['shotWind', 0.3];
        const beats: PoseName[] = ['punch', 'heavy', 'kick', 'crouchPunch', 'rising'];
        const beat = Math.floor(((this.frame - move.startup) / move.active) * beats.length);
        return [beats[Math.min(beat, beats.length - 1)] ?? 'heavy', 0.5];
      }
    }
  }

  private animate() {
    const [name, speed] = this.targetPose();
    let target: Pose = POSES[name];
    if (this.state === 'free' && !this.crouching) {
      this.walkPhase += this.walking * 0.2 * (0.7 + this.character.speed / 6);
      const breath = Math.sin(this.frame * 0.09) * 2.2;
      const stride = this.walking === 0 ? 0 : Math.sin(this.walkPhase) * 24;
      const lift = this.walking === 0 ? 0 : Math.max(0, Math.cos(this.walkPhase)) * 26;
      const back = this.walking === 0 ? 0 : Math.max(0, -Math.cos(this.walkPhase)) * 26;
      target = {
        ...target,
        lean: target.lean + breath,
        frontArm: [target.frontArm[0] + breath * 1.5, target.frontArm[1] - breath * 2],
        backArm: [target.backArm[0] - breath, target.backArm[1] + breath * 2],
        frontLeg: [target.frontLeg[0] + stride * 0.8 + lift * 0.4, target.frontLeg[1] + stride * 0.8 - lift],
        backLeg: [target.backLeg[0] - stride * 0.8 + back * 0.4, target.backLeg[1] - stride * 0.8 - back],
      };
    }
    this.pose = blend(this.pose, target, speed);

    const fast = this.moveId === 'super' || this.moveId === 'rush' || this.moveId === 'rising';
    if (fast && this.frame % 3 === 0) this.trail.push({ x: this.x, y: this.y, pose: this.pose });
    if (this.trail.length > 4 || (!fast && this.trail.length > 0)) this.trail.shift();
  }
}
