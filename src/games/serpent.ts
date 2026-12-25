import { drawHud, fillRound, HUD_HEIGHT, withGlow } from '../engine/draw';
import { Particles } from '../engine/particles';
import {
  type Direction,
  type Game,
  type GameContext,
  HEIGHT,
  IDLE_INPUT,
  type Input,
  WIDTH,
} from '../engine/types';

const CELL = 24;
export const COLS = WIDTH / CELL;
export const ROWS = 24;
const TOP = HUD_HEIGHT + (HEIGHT - HUD_HEIGHT - ROWS * CELL) / 2;
const FOOD_PER_LEVEL = 5;
const BONUS_SECONDS = 6;

interface Cell {
  x: number;
  y: number;
}

const DELTA: Record<Direction, Cell> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
const OPPOSITE: Record<Direction, Direction> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};
const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;

export class Serpent implements Game {
  score = 0;
  isOver = false;
  level = 1;
  body: Cell[] = [
    { x: 7, y: 12 },
    { x: 6, y: 12 },
    { x: 5, y: 12 },
    { x: 4, y: 12 },
  ];
  direction: Direction = 'right';
  food: Cell;
  bonus: (Cell & { time: number }) | null = null;

  private turns: Direction[] = [];
  private timer = 0;
  private growth = 0;
  private eaten = 0;
  private time = 0;
  private readonly particles = new Particles();

  constructor(private readonly ctx: GameContext) {
    this.food = this.freeCell();
  }

  update(dt: number, input: Input) {
    this.time += dt;
    this.particles.update(dt);
    if (this.isOver) return;

    if (input.pressed) this.turn(input.pressed);
    if (this.bonus && (this.bonus.time -= dt) <= 0) this.bonus = null;

    this.timer += dt;
    const stepTime = Math.max(0.065, 0.15 - (this.level - 1) * 0.011);
    if (this.timer >= stepTime) {
      this.timer -= stepTime;
      this.advance();
    }
  }

  private turn(direction: Direction) {
    const last = this.turns.at(-1) ?? this.direction;
    if (direction !== last && direction !== OPPOSITE[last] && this.turns.length < 2) {
      this.turns.push(direction);
    }
  }

  private advance() {
    this.direction = this.turns.shift() ?? this.direction;
    const head = this.next(this.direction);
    if (this.growth > 0) this.growth--;
    else this.body.pop();

    if (this.isBlocked(head)) {
      this.isOver = true;
      this.particles.burst(...this.center(this.body[0] ?? head), '#5dff9b', 30);
      this.ctx.play('lose');
      return;
    }
    this.body.unshift(head);

    if (same(head, this.food)) {
      this.score += 10 * this.level;
      this.growth += 1;
      this.eaten++;
      this.particles.burst(...this.center(head), '#ff4d8d');
      if (this.eaten % FOOD_PER_LEVEL === 0) {
        this.level++;
        this.bonus = { ...this.freeCell(), time: BONUS_SECONDS };
        this.ctx.play('levelUp');
      } else {
        this.ctx.play('eat');
      }
      this.food = this.freeCell();
    } else if (this.bonus && same(head, this.bonus)) {
      this.score += 50 * this.level;
      this.growth += 2;
      this.particles.burst(...this.center(head), '#ffd23f', 20);
      this.bonus = null;
      this.ctx.play('power');
    }
  }

  private next(direction: Direction): Cell {
    const head = this.body[0]!;
    return { x: head.x + DELTA[direction].x, y: head.y + DELTA[direction].y };
  }

  private isBlocked(cell: Cell) {
    return (
      cell.x < 0 ||
      cell.y < 0 ||
      cell.x >= COLS ||
      cell.y >= ROWS ||
      this.body.some((part) => same(part, cell))
    );
  }

  private freeCell(): Cell {
    const free: Cell[] = [];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const cell = { x, y };
        const taken =
          this.body.some((part) => same(part, cell)) ||
          (this.food && same(this.food, cell)) ||
          (this.bonus && same(this.bonus, cell));
        if (!taken) free.push(cell);
      }
    }
    return free[Math.floor(this.ctx.random() * free.length)] ?? { x: 0, y: 0 };
  }

  private center(cell: Cell): [number, number] {
    return [(cell.x + 0.5) * CELL, TOP + (cell.y + 0.5) * CELL];
  }

  /** Casillas libres alcanzables desde `start`; deja de contar al superar el largo del cuerpo. */
  private roomFrom(start: Cell): number {
    const key = (cell: Cell) => cell.y * COLS + cell.x;
    const seen = new Set([key(start)]);
    const pending = [start];
    while (pending.length > 0 && seen.size <= this.body.length) {
      const cell = pending.pop()!;
      for (const delta of Object.values(DELTA)) {
        const next = { x: cell.x + delta.x, y: cell.y + delta.y };
        if (this.isBlocked(next) || seen.has(key(next))) continue;
        seen.add(key(next));
        pending.push(next);
      }
    }
    return seen.size;
  }

  autopilot(): Input {
    const target = this.bonus ?? this.food;
    const options = (['up', 'down', 'left', 'right'] as const)
      .filter((d) => d !== OPPOSITE[this.direction] && !this.isBlocked(this.next(d)))
      .map((d) => {
        const cell = this.next(d);
        const distance = Math.abs(cell.x - target.x) + Math.abs(cell.y - target.y);
        // Evita meterse en huecos donde no cabe el cuerpo entero.
        const trapped = this.roomFrom(cell) < this.body.length;
        return { d, cost: distance + (trapped ? 1000 : 0) };
      })
      .sort((a, b) => a.cost - b.cost);
    this.turns = [];
    return { ...IDLE_INPUT, pressed: options[0]?.d ?? null };
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = '#04120c';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = '#0a2a1b';
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        ctx.fillRect(x * CELL + CELL / 2 - 1, TOP + y * CELL + CELL / 2 - 1, 2, 2);
      }
    }

    const pulse = 1 + Math.sin(this.time * 7) * 0.12;
    withGlow(ctx, '#ff4d8d', 18, () => {
      ctx.beginPath();
      ctx.arc(...this.center(this.food), 8 * pulse, 0, Math.PI * 2);
      ctx.fill();
    });
    if (this.bonus) {
      const { bonus } = this;
      withGlow(ctx, '#ffd23f', 22, () => {
        const [x, y] = this.center(bonus);
        ctx.translate(x, y);
        ctx.rotate(this.time * 3);
        ctx.fillRect(-8, -8, 16, 16);
      });
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(0, HUD_HEIGHT, (WIDTH * bonus.time) / BONUS_SECONDS, 4);
    }

    withGlow(ctx, '#5dff9b', 10, () => {
      this.body.forEach((part, i) => {
        ctx.fillStyle = `hsl(${146 + i * 1.6} 100% ${Math.max(38, 68 - i * 0.9)}%)`;
        const inset = i === 0 ? 1 : 2;
        fillRound(
          ctx,
          part.x * CELL + inset,
          TOP + part.y * CELL + inset,
          CELL - inset * 2,
          CELL - inset * 2,
          i === 0 ? 8 : 6,
        );
      });
    });
    const head = this.body[0];
    if (head) {
      const [x, y] = this.center(head);
      const d = DELTA[this.direction];
      ctx.fillStyle = '#04120c';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(x + d.x * 4 + d.y * side * 5, y + d.y * 4 + d.x * side * 5, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    this.particles.draw(ctx);
    drawHud(ctx, { score: this.score, level: this.level, color: '#5dff9b' });
  }
}
