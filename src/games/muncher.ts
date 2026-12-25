import { drawHud, withGlow } from '../engine/draw';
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
import {
  DEN,
  DIRECTIONS,
  firstStepTo,
  isOpen,
  MAZE,
  MAZE_COLS,
  MAZE_ROWS,
  neighbour,
  PLAYER_START,
  REVERSE,
  type Tile,
  VECTOR,
} from './maze';

const CELL = 24;
const LEFT = (WIDTH - MAZE_COLS * CELL) / 2;
const TOP = 70;
const PLAYER_SPEED = 7.2;
const READY_SECONDS = 1.4;

/** Entidad que se desliza de una casilla a la siguiente. */
interface Mover {
  tile: Tile;
  direction: Direction | null;
  /** Avance hacia la siguiente casilla, de 0 a 1. */
  progress: number;
}
type Personality = 'hunter' | 'ambusher' | 'wanderer' | 'shy';
interface Robot extends Mover {
  personality: Personality;
  color: string;
  state: 'waiting' | 'roaming' | 'returning';
  wait: number;
  scared: boolean;
}

const ROBOTS: { personality: Personality; color: string; wait: number }[] = [
  { personality: 'hunter', color: '#ff3d5a', wait: 0 },
  { personality: 'ambusher', color: '#ff7be5', wait: 2.5 },
  { personality: 'wanderer', color: '#3ddcff', wait: 5 },
  { personality: 'shy', color: '#9dff4d', wait: 8 },
];

const sameTile = (a: Tile, b: Tile) => a.x === b.x && a.y === b.y;
const distance = (a: Tile, b: Tile) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export class Muncher implements Game {
  score = 0;
  isOver = false;
  level = 1;
  lives = 3;
  /** Lo que queda por comer: `.` es un punto y `o` una pila. */
  pellets = new Map<string, '.' | 'o'>();
  player: Mover = { tile: PLAYER_START, direction: null, progress: 0 };
  robots: Robot[] = [];

  private wanted: Direction | null = null;
  private facing: Direction = 'left';
  private scaredTime = 0;
  private combo = 0;
  private ready = READY_SECONDS;
  private time = 0;
  private readonly particles = new Particles();

  constructor(private readonly ctx: GameContext) {
    this.fillPellets();
    this.placeEveryone();
  }

  private fillPellets() {
    MAZE.forEach((row, y) =>
      [...row].forEach((char, x) => {
        if (char === '.' || char === 'o') this.pellets.set(`${x},${y}`, char);
      }),
    );
  }

  private placeEveryone() {
    this.player = { tile: PLAYER_START, direction: null, progress: 0 };
    this.wanted = null;
    this.scaredTime = 0;
    this.ready = READY_SECONDS;
    this.robots = ROBOTS.map((robot) => ({
      ...robot,
      tile: DEN,
      direction: null,
      progress: 0,
      state: 'waiting',
      scared: false,
    }));
  }

  update(dt: number, input: Input) {
    this.time += dt;
    this.particles.update(dt);
    if (this.isOver) return;

    if (input.pressed) this.wanted = input.pressed;
    if (this.ready > 0) {
      this.ready -= dt;
      return;
    }

    this.scaredTime = Math.max(0, this.scaredTime - dt);
    if (this.scaredTime === 0) for (const robot of this.robots) robot.scared = false;

    this.movePlayer(dt);
    for (const robot of this.robots) this.moveRobot(robot, dt);
    this.checkContacts();

    if (this.pellets.size === 0) {
      this.level++;
      this.score += 200;
      this.ctx.play('levelUp');
      this.fillPellets();
      this.placeEveryone();
    }
  }

  private movePlayer(dt: number) {
    const { player } = this;
    // Dar media vuelta es inmediato; el resto de giros espera a la casilla.
    if (player.direction && this.wanted === REVERSE[player.direction]) {
      player.tile = neighbour(player.tile, player.direction);
      player.direction = this.wanted;
      player.progress = 1 - player.progress;
    }
    this.slide(player, PLAYER_SPEED * dt, () => {
      this.eat(player.tile);
      if (this.wanted && isOpen(neighbour(player.tile, this.wanted))) return this.wanted;
      const current = player.direction;
      return current && isOpen(neighbour(player.tile, current)) ? current : null;
    });
    if (player.direction) this.facing = player.direction;
  }

  /** Avanza una entidad y le pide rumbo cada vez que llega a una casilla. */
  private slide(mover: Mover, amount: number, choose: () => Direction | null) {
    if (mover.direction === null) mover.direction = choose();
    if (mover.direction === null) return;
    mover.progress += amount;
    while (mover.progress >= 1) {
      mover.progress -= 1;
      mover.tile = neighbour(mover.tile, mover.direction);
      mover.direction = choose();
      if (mover.direction === null) {
        mover.progress = 0;
        return;
      }
    }
  }

  private eat(tile: Tile) {
    const key = `${tile.x},${tile.y}`;
    const pellet = this.pellets.get(key);
    if (!pellet) return;
    this.pellets.delete(key);
    if (pellet === '.') {
      this.score += 10;
      this.ctx.play('eat');
      return;
    }
    this.score += 50;
    this.combo = 0;
    this.scaredTime = Math.max(2.5, 7 - this.level * 0.6);
    for (const robot of this.robots) {
      if (robot.state !== 'returning') robot.scared = true;
    }
    this.ctx.play('power');
  }

  private moveRobot(robot: Robot, dt: number) {
    if (robot.state === 'waiting') {
      robot.wait -= dt;
      if (robot.wait > 0) return;
      robot.state = 'roaming';
    }
    const cruise = Math.min(7.4, 5.6 + this.level * 0.3);
    const speed = robot.state === 'returning' ? 14 : robot.scared ? 3.8 : cruise;
    this.slide(robot, speed * dt, () => this.steer(robot));
  }

  private steer(robot: Robot): Direction | null {
    const { tile } = robot;
    if (robot.state === 'returning') {
      if (!sameTile(tile, DEN)) {
        return firstStepTo(tile, (t) => sameTile(t, DEN), { throughDoor: true });
      }
      robot.state = 'roaming';
    }
    // Dentro de la guarida solo interesa salir.
    if (tile.y >= DEN.y - 1 && tile.y <= DEN.y && Math.abs(tile.x - DEN.x) <= 1) {
      return tile.x === DEN.x ? 'up' : tile.x < DEN.x ? 'right' : 'left';
    }

    const back = robot.direction && REVERSE[robot.direction];
    const open = DIRECTIONS.filter((d) => isOpen(neighbour(tile, d)));
    const options = open.length > 1 ? open.filter((d) => d !== back) : open;
    if (options.length <= 1) return options[0] ?? null;
    if (robot.scared || robot.personality === 'wanderer') {
      return options[Math.floor(this.ctx.random() * options.length)]!;
    }
    const target = this.targetFor(robot);
    return options.reduce((best, d) =>
      distance(neighbour(tile, d), target) < distance(neighbour(tile, best), target) ? d : best,
    );
  }

  private targetFor(robot: Robot): Tile {
    const { tile } = this.player;
    if (robot.personality === 'ambusher') {
      const { x, y } = VECTOR[this.facing];
      return { x: tile.x + x * 4, y: tile.y + y * 4 };
    }
    // El tímido persigue de lejos y huye a su esquina cuando se acerca.
    if (robot.personality === 'shy' && distance(robot.tile, tile) < 7) {
      return { x: 1, y: MAZE_ROWS - 2 };
    }
    return tile;
  }

  private checkContacts() {
    const [px, py] = this.position(this.player);
    for (const robot of this.robots) {
      if (robot.state !== 'roaming') continue;
      const [rx, ry] = this.position(robot);
      if (Math.hypot(px - rx, py - ry) > CELL * 0.65) continue;
      if (robot.scared) {
        this.combo++;
        this.score += 100 * 2 ** this.combo;
        robot.scared = false;
        robot.state = 'returning';
        this.particles.burst(rx, ry, robot.color, 16);
        this.ctx.play('hit');
        continue;
      }
      this.lives--;
      this.particles.burst(px, py, '#ff9a2e', 26);
      if (this.lives === 0) {
        this.isOver = true;
        this.ctx.play('lose');
      } else {
        this.ctx.play('explode');
        this.placeEveryone();
      }
      return;
    }
  }

  private position({ tile, direction, progress }: Mover): [number, number] {
    const d = direction ? VECTOR[direction] : { x: 0, y: 0 };
    return [
      LEFT + (tile.x + 0.5 + d.x * progress) * CELL,
      TOP + (tile.y + 0.5 + d.y * progress) * CELL,
    ];
  }

  autopilot(): Input {
    const from = this.player.direction
      ? neighbour(this.player.tile, this.player.direction)
      : this.player.tile;
    const danger = this.robots.filter((r) => r.state === 'roaming' && !r.scared);
    const step =
      firstStepTo(from, (t) => this.pellets.has(`${t.x},${t.y}`), {
        avoid: (t) => danger.some((r) => distance(r.tile, t) < 4),
      }) ??
      DIRECTIONS.filter((d) => isOpen(neighbour(from, d))).sort((a, b) => {
        const safety = (d: Direction) =>
          Math.min(99, ...danger.map((r) => distance(r.tile, neighbour(from, d))));
        return safety(b) - safety(a);
      })[0] ??
      null;
    return { ...IDLE_INPUT, pressed: step };
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = '#06031c';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    this.drawWalls(ctx);

    ctx.fillStyle = '#ffd9a8';
    for (const [key, kind] of this.pellets) {
      const [x, y] = key.split(',').map(Number) as [number, number];
      const radius = kind === '.' ? 2.6 : 6.5 + Math.sin(this.time * 6) * 1.5;
      ctx.beginPath();
      ctx.arc(LEFT + (x + 0.5) * CELL, TOP + (y + 0.5) * CELL, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!this.isOver) this.drawPlayer(ctx);
    for (const robot of this.robots) this.drawRobot(ctx, robot);
    this.particles.draw(ctx);
    drawHud(ctx, { score: this.score, level: this.level, lives: this.lives, color: '#ff9a2e' });
  }

  private drawWalls(ctx: CanvasRenderingContext2D) {
    const wall = (x: number, y: number) => (MAZE[y]?.[x] ?? '#') === '#';
    const inset = 5;
    withGlow(ctx, '#4b5dff', 8, () => {
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let y = 0; y < MAZE_ROWS; y++) {
        for (let x = 0; x < MAZE_COLS; x++) {
          if (!wall(x, y)) continue;
          for (const side of DIRECTIONS) {
            const { x: dx, y: dy } = VECTOR[side];
            if (wall(x + dx, y + dy)) continue;
            // El trazo va metido en el muro, así que en las esquinas hay que
            // acortarlo (convexas) o alargarlo (cóncavas) para que cierre.
            const reach = (ex: number, ey: number) => {
              if (!wall(x + ex, y + ey)) return CELL / 2 - inset;
              return wall(x + ex + dx, y + ey + dy) ? CELL / 2 + inset : CELL / 2;
            };
            const cx = LEFT + (x + 0.5) * CELL + dx * (CELL / 2 - inset);
            const cy = TOP + (y + 0.5) * CELL + dy * (CELL / 2 - inset);
            const before = reach(-dy, -dx);
            const after = reach(dy, dx);
            ctx.moveTo(cx - dy * before, cy - dx * before);
            ctx.lineTo(cx + dy * after, cy + dx * after);
          }
        }
      }
      ctx.stroke();
    });
    ctx.fillStyle = '#ff7be5';
    ctx.fillRect(LEFT + DEN.x * CELL, TOP + (DEN.y - 1) * CELL + 10, CELL, 4);
  }

  private drawPlayer(ctx: CanvasRenderingContext2D) {
    const [x, y] = this.position(this.player);
    const bite = this.player.direction ? Math.abs(Math.sin(this.time * 13)) * 8 : 3;
    withGlow(ctx, '#ff9a2e', 14, () => {
      ctx.translate(x, y);
      const angles: Record<Direction, number> = {
        right: 0,
        down: Math.PI / 2,
        left: Math.PI,
        up: -Math.PI / 2,
      };
      ctx.rotate(angles[this.facing]);
      if (this.facing === 'left') ctx.scale(1, -1);
      // Bicho cuadrado con antena: personaje propio de la sala.
      ctx.beginPath();
      ctx.moveTo(-10, -7);
      ctx.quadraticCurveTo(-10, -11, -5, -11);
      ctx.lineTo(7, -11);
      ctx.quadraticCurveTo(11, -11, 11, -bite);
      ctx.lineTo(-2, 0);
      ctx.lineTo(11, bite);
      ctx.quadraticCurveTo(11, 11, 7, 11);
      ctx.lineTo(-5, 11);
      ctx.quadraticCurveTo(-10, 11, -10, 7);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-5, -10);
      ctx.lineTo(-9, -16);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#06031c';
      ctx.fillRect(-1, -8, 4, 4);
    });
  }

  private drawRobot(ctx: CanvasRenderingContext2D, robot: Robot) {
    const [x, y] = this.position(robot);
    const blinking = this.scaredTime < 2 && Math.floor(this.time * 8) % 2 === 0;
    const color = robot.scared ? (blinking ? '#ffffff' : '#3b4bff') : robot.color;
    if (robot.state !== 'returning') {
      withGlow(ctx, color, 12, () => {
        ctx.beginPath();
        ctx.roundRect(x - 10, y - 9, 20, 15, 4);
        ctx.fill();
        const roll = Math.floor(this.time * 10) % 2;
        for (let i = 0; i < 4; i++) ctx.fillRect(x - 10 + i * 5 + roll * 2, y + 7, 3, 4);
        ctx.fillRect(x - 1, y - 13, 2, 5);
      });
    }
    ctx.fillStyle = robot.scared ? '#ffd9a8' : '#ffffff';
    ctx.fillRect(x - 6, y - 5, 5, 6);
    ctx.fillRect(x + 1, y - 5, 5, 6);
    if (!robot.scared) {
      const d = robot.direction ? VECTOR[robot.direction] : { x: 0, y: 0 };
      ctx.fillStyle = '#10082e';
      ctx.fillRect(x - 5 + d.x, y - 3 + d.y * 2, 3, 3);
      ctx.fillRect(x + 2 + d.x, y - 3 + d.y * 2, 3, 3);
    }
  }
}
