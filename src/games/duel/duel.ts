import { type Game, type GameContext, IDLE_INPUT, type Input } from '../../engine/types';
import { Brain, type Threat } from './ai';
import { type Command, Fighter, NO_COMMAND, VIEW_WIDTH, WORLD_WIDTH } from './fighter';
import { drawDuel, drawSelect, drawVersus } from './drawDuel';
import { type Move, MOVES } from './moves';
import { type Character, PLAYABLE, ROSTER, type Stage } from './roster';

const ROUND_SECONDS = 60;
const ROUNDS_TO_WIN = 2;
const CONTINUES = 2;
const CONTINUE_SECONDS = 9;

/** Cada combate del torneo sube la habilidad del rival y el daño que hace. */
const DIFFICULTY = [
  { skill: 0.12, strength: 0.7 },
  { skill: 0.4, strength: 0.86 },
  { skill: 0.64, strength: 1 },
  { skill: 0.88, strength: 1.08 },
];

export type Phase = 'select' | 'versus' | 'intro' | 'fight' | 'ko' | 'continue';

export interface Projectile {
  owner: 0 | 1;
  x: number;
  y: number;
  vx: number;
  damage: number;
  age: number;
}
export interface Spark {
  x: number;
  y: number;
  color: string;
  size: number;
  age: number;
}

export class Duel implements Game {
  score = 0;
  isOver = false;
  ending: string | null = null;

  phase: Phase = 'select';
  /** Segundos transcurridos en la fase actual. */
  clock = 0;
  time = 0;
  cursor = 0;
  chosen = 0;
  opponents: number[] = [];
  bout = 0;
  round = 1;
  wins: [number, number] = [0, 0];
  timeLeft = ROUND_SECONDS;
  continues = CONTINUES;
  won = false;
  fighters: [Fighter, Fighter];
  projectiles: Projectile[] = [];
  sparks: Spark[] = [];
  camera = 0;
  shake = 0;
  message = '';
  /** Pausa breve al impactar: da peso a los golpes. */
  freeze = 0;

  private brain: Brain;
  private readonly pilot: Brain;

  constructor(private readonly ctx: GameContext) {
    this.fighters = this.createFighters();
    this.brain = new Brain(0, ctx.random);
    this.pilot = new Brain(0.75, ctx.random);
  }

  get rival(): Character {
    return ROSTER[this.opponents[this.bout] ?? 1]!;
  }

  get stage(): Stage {
    return this.rival.stage;
  }

  private get difficulty() {
    return DIFFICULTY[Math.min(this.bout, DIFFICULTY.length - 1)]!;
  }

  private createFighters(): [Fighter, Fighter] {
    const middle = WORLD_WIDTH / 2;
    const { play } = this.ctx;
    return [
      new Fighter(ROSTER[this.chosen]!, middle - 120, 1, play),
      new Fighter(this.rival, middle + 120, -1, play, this.difficulty.strength),
    ];
  }

  private go(phase: Phase) {
    this.phase = phase;
    this.clock = 0;
  }

  update(dt: number, input: Input) {
    this.time += dt;
    this.clock += dt;
    if (this.isOver) return;
    const confirm = input.tapped.length > 0;

    switch (this.phase) {
      case 'select':
        if (input.pressed === 'left' || input.pressed === 'up') this.moveCursor(-1);
        if (input.pressed === 'right' || input.pressed === 'down') this.moveCursor(1);
        if (confirm && this.clock > 0.25) this.choose();
        break;
      case 'versus':
        if (this.clock > 2.4 || (confirm && this.clock > 0.5)) this.startRound();
        break;
      case 'intro':
        this.runFighters(NO_COMMAND, NO_COMMAND);
        this.message = this.clock < 1.1 ? `Asalto ${this.round}` : '¡A luchar!';
        if (this.clock > 1.7) {
          this.message = '';
          this.ctx.play('bell');
          this.go('fight');
        }
        break;
      case 'fight':
        this.timeLeft = Math.max(0, this.timeLeft - dt);
        this.runFighters(toCommand(input), this.brain.think(this.fighters[1], this.fighters[0], this.threatTo(1)));
        this.checkRoundEnd();
        break;
      case 'ko':
        // Cámara lenta justo después del golpe definitivo.
        if (this.clock > 0.9 || Math.floor(this.time * 60) % 3 === 0) {
          this.runFighters(NO_COMMAND, NO_COMMAND);
        }
        if (this.clock > 3.4) this.nextRound();
        break;
      case 'continue':
        if (confirm && this.clock > 0.4) {
          this.continues--;
          this.beginBout();
        } else if (this.clock > CONTINUE_SECONDS) {
          this.isOver = true;
          this.ctx.play('lose');
        }
        break;
    }
  }

  private moveCursor(by: number) {
    this.cursor = (this.cursor + by + PLAYABLE) % PLAYABLE;
    this.ctx.play('bounce');
  }

  private choose() {
    this.chosen = this.cursor;
    this.opponents = [];
    for (let i = 1; i < PLAYABLE; i++) this.opponents.push((this.chosen + i) % PLAYABLE);
    this.opponents.push(ROSTER.length - 1);
    this.ctx.play('power');
    this.beginBout();
  }

  private beginBout() {
    this.round = 1;
    this.wins = [0, 0];
    this.brain = new Brain(this.difficulty.skill, this.ctx.random);
    this.fighters = this.createFighters();
    this.go('versus');
  }

  private startRound() {
    const meters = this.fighters.map((fighter) => fighter.meter);
    this.fighters = this.createFighters();
    this.fighters.forEach((fighter, i) => {
      fighter.meter = this.round === 1 ? 0 : meters[i]!;
    });
    this.projectiles = [];
    this.sparks = [];
    this.freeze = 0;
    this.timeLeft = ROUND_SECONDS;
    this.camera = (WORLD_WIDTH - VIEW_WIDTH) / 2;
    this.go('intro');
  }

  /** Avanza un fotograma de combate. */
  private runFighters(first: Command, second: Command) {
    const [a, b] = this.fighters;
    a.listen(first);
    b.listen(second);
    this.shake *= 0.86;
    for (const spark of this.sparks) spark.age++;
    this.sparks = this.sparks.filter((spark) => spark.age < 18);
    if (this.freeze > 0) {
      this.freeze--;
      return;
    }

    a.update(b);
    b.update(a);
    this.separate(a, b);
    this.launchShots();
    if (this.phase === 'fight') {
      this.resolveHit(0);
      this.resolveHit(1);
    }
    this.moveProjectiles();

    const target = (a.x + b.x) / 2 - VIEW_WIDTH / 2;
    const goal = Math.min(WORLD_WIDTH - VIEW_WIDTH, Math.max(0, target));
    this.camera += (goal - this.camera) * 0.14;
  }

  private separate(a: Fighter, b: Fighter) {
    const gap = Math.abs(a.x - b.x);
    const apart = 25 * (a.character.scale + b.character.scale);
    const sameHeight = Math.abs(a.y - b.y) < 84;
    const solid = a.state !== 'down' && b.state !== 'down';
    if (gap < apart && sameHeight && solid) {
      const push = (apart - gap) / 2;
      const side = a.x === b.x ? -a.facing : Math.sign(a.x - b.x);
      a.x += side * push;
      b.x -= side * push;
    }
    // Ninguno puede salirse de lo que abarca la cámara.
    const limit = VIEW_WIDTH - 60;
    const excess = Math.abs(a.x - b.x) - limit;
    if (excess > 0) {
      const side = Math.sign(a.x - b.x);
      a.x -= (side * excess) / 2;
      b.x += (side * excess) / 2;
    }
    for (const fighter of [a, b]) {
      fighter.x = Math.min(WORLD_WIDTH - 44, Math.max(44, fighter.x));
    }
  }

  private launchShots() {
    this.fighters.forEach((fighter, i) => {
      if (fighter.moveId !== 'shot' || fighter.frame !== MOVES.shot.startup) return;
      if (this.projectiles.some((shot) => shot.owner === i)) return;
      this.projectiles.push({
        owner: i as 0 | 1,
        x: fighter.x + fighter.facing * 52,
        y: 84 * fighter.character.scale,
        vx: fighter.facing * 6.2,
        damage: fighter.shotDamage,
        age: 0,
      });
      fighter.gainMeter(4);
    });
  }

  private moveProjectiles() {
    for (const shot of this.projectiles) {
      shot.x += shot.vx;
      shot.age++;
    }
    const [first, second] = this.projectiles;
    if (first && second && first.owner !== second.owner && Math.abs(first.x - second.x) < 28) {
      this.spark((first.x + second.x) / 2, first.y, '#ffffff', 34);
      this.projectiles = [];
      this.ctx.play('explode');
      return;
    }
    this.projectiles = this.projectiles.filter((shot) => {
      const foe = this.fighters[shot.owner === 0 ? 1 : 0];
      const near = Math.abs(shot.x - foe.x) < 30;
      const level = shot.y > foe.y && shot.y < foe.y + foe.bodyTop;
      if (near && level && foe.isVulnerable && this.phase === 'fight') {
        this.applyHit(shot.owner, MOVES.shot, shot.damage, shot.x - shot.vx * 6, shot.y);
        return false;
      }
      return shot.x > this.camera - 40 && shot.x < this.camera + VIEW_WIDTH + 40;
    });
  }

  private resolveHit(index: 0 | 1) {
    const attacker = this.fighters[index];
    const foe = this.fighters[index === 0 ? 1 : 0];
    if (!attacker.reaches(foe)) return;
    const { move, damage } = attacker.landHit();
    const height = ((move.bottom + move.top) / 2) * attacker.character.scale + attacker.y;
    this.applyHit(index, move, damage, attacker.x, height);
  }

  private applyHit(index: 0 | 1, move: Move, damage: number, from: number, height: number) {
    const attacker = this.fighters[index];
    const foe = this.fighters[index === 0 ? 1 : 0];
    const impact = foe.receive(move, damage, from);
    const x = foe.x - Math.sign(foe.x - from) * 16;
    if (impact.blocked) {
      this.spark(x, height, '#9fd0ff', 16);
      this.freeze = 5;
      this.ctx.play('block');
      attacker.vx = -attacker.facing * 2;
      return;
    }
    attacker.gainMeter(impact.damage * 1.1);
    const strong = move.special || move.knockdown || damage > 9;
    this.spark(x, height, attacker.character.energy, strong ? 40 : 25);
    this.freeze = strong ? 9 : 6;
    this.shake = strong ? 9 : 3;
    this.ctx.play(strong ? 'explode' : 'punch');
    // Si el rival está contra la pared, quien retrocede es el atacante.
    if (foe.x <= 46 || foe.x >= WORLD_WIDTH - 46) attacker.vx = -attacker.facing * move.push * 0.8;
    if (index === 0) this.score += Math.round(impact.damage * 10) * foe.combo;
  }

  private spark(x: number, y: number, color: string, size: number) {
    this.sparks.push({ x, y, color, size, age: 0 });
  }

  private threatTo(index: 0 | 1): Threat | null {
    const shot = this.projectiles.find((p) => p.owner !== index);
    if (!shot) return null;
    return { x: shot.x, incoming: Math.sign(this.fighters[index].x - shot.x) === Math.sign(shot.vx) };
  }

  private checkRoundEnd() {
    const [a, b] = this.fighters;
    const knockout = a.health <= 0 || b.health <= 0;
    if (!knockout && this.timeLeft > 0) return;
    const [shareA, shareB] = [a.health / a.character.health, b.health / b.character.health];
    this.message = !knockout ? '¡Tiempo!' : shareA === 1 ? '¡Perfecto!' : 'K. O.';
    if (shareA === shareB) {
      this.message = 'Empate';
    } else {
      const winner = shareA > shareB ? 0 : 1;
      this.wins[winner]++;
      if (winner === 0) {
        const bonus = Math.round(shareA * 1000) + Math.round(this.timeLeft) * 20;
        this.score += bonus * (this.bout + 1);
      }
    }
    if (knockout) {
      this.freeze = 16;
      this.shake = 16;
    }
    this.ctx.play('bell');
    this.go('ko');
  }

  private nextRound() {
    this.message = '';
    if (this.wins[0] >= ROUNDS_TO_WIN) {
      this.bout++;
      if (this.bout === this.opponents.length) {
        this.bout--;
        this.score += 10000 + this.continues * 5000;
        this.ending = '¡Has ganado el torneo!';
        this.won = true;
        this.isOver = true;
        this.ctx.play('levelUp');
        return;
      }
      this.ctx.play('levelUp');
      this.beginBout();
    } else if (this.wins[1] >= ROUNDS_TO_WIN) {
      if (this.continues > 0) this.go('continue');
      else {
        this.isOver = true;
        this.ctx.play('lose');
      }
    } else {
      this.round++;
      this.startRound();
    }
  }

  get continueCount() {
    return Math.max(0, Math.ceil(CONTINUE_SECONDS - this.clock));
  }

  autopilot(): Input {
    if (this.phase !== 'fight') {
      const ready = this.clock > 1;
      if (this.phase === 'select' && !ready) {
        const step = this.ctx.random() < 0.05 ? 'right' : null;
        return { ...IDLE_INPUT, pressed: step };
      }
      return { ...IDLE_INPUT, tapped: ready ? ['action'] : [] };
    }
    const command = this.pilot.think(this.fighters[0], this.fighters[1], this.threatTo(0));
    const button = { punch: 'action', kick: 'alt', special: 'special' } as const;
    return {
      ...IDLE_INPUT,
      left: command.x < 0,
      right: command.x > 0,
      up: command.up,
      down: command.down,
      tapped: command.tap ? [button[command.tap]] : [],
    };
  }

  draw(ctx: CanvasRenderingContext2D) {
    if (this.phase === 'select') drawSelect(ctx, this);
    else if (this.phase === 'versus') drawVersus(ctx, this);
    else drawDuel(ctx, this);
  }
}

function toCommand(input: Input): Command {
  const x = (Number(input.right) - Number(input.left)) as Command['x'];
  const tap = input.tapped.includes('special')
    ? 'special'
    : input.tapped.includes('alt')
      ? 'kick'
      : input.tapped.includes('action')
        ? 'punch'
        : null;
  return { x, up: input.up, down: input.down, tap };
}
