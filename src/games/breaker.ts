import { drawHud, fillRound, GAME_FONT, HUD_HEIGHT, withGlow } from '../engine/draw';
import { Particles } from '../engine/particles';
import {
  type Game,
  type GameContext,
  HEIGHT,
  IDLE_INPUT,
  type Input,
  WIDTH,
} from '../engine/types';

const COLS = 8;
const GAP = 6;
const BRICK_W = (WIDTH - GAP * (COLS + 1)) / COLS;
const BRICK_H = 20;
const BRICKS_TOP = 92;
const PADDLE_Y = 588;
const PADDLE_SPEED = 520;
const RADIUS = 7;
const ROW_COLORS = ['#ff3d81', '#ff6a3d', '#ffc23d', '#4dff9d', '#3dd5ff', '#8f6bff'];

/** Cada carácter es un ladrillo: `1` y `2` son sus golpes, `.` es un hueco. */
const LEVELS = [
  ['11111111', '11111111', '11111111', '11111111'],
  ['1.1.1.1.', '.1.1.1.1', '22222222', '1.1.1.1.', '.1.1.1.1'],
  ['...11...', '..1221..', '.122221.', '..1221..', '...11...', '11....11'],
  ['2.1111.2', '2.1..1.2', '2.1..1.2', '2.1111.2', '22222222'],
];

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
}
interface Brick {
  x: number;
  y: number;
  hits: number;
  color: string;
}
type PowerKind = 'wide' | 'multi' | 'life';
interface PowerUp {
  x: number;
  y: number;
  kind: PowerKind;
}

const POWER_LOOK: Record<PowerKind, { label: string; color: string }> = {
  wide: { label: 'A', color: '#3dd5ff' },
  multi: { label: 'M', color: '#ffc23d' },
  life: { label: '+1', color: '#4dff9d' },
};

export class Breaker implements Game {
  score = 0;
  isOver = false;
  level = 1;
  lives = 3;
  paddleX = WIDTH / 2;
  balls: Ball[] = [];
  bricks: Brick[] = [];
  powerUps: PowerUp[] = [];
  /** La bola espera sobre la pala hasta que el jugador saca. */
  serving = true;

  private wideTime = 0;
  private time = 0;
  private readonly particles = new Particles();

  constructor(private readonly ctx: GameContext) {
    this.loadLevel();
  }

  get paddleWidth() {
    return this.wideTime > 0 ? 136 : 88;
  }

  private get ballSpeed() {
    return Math.min(560, 330 + (this.level - 1) * 28);
  }

  private loadLevel() {
    const layout = LEVELS[(this.level - 1) % LEVELS.length]!;
    this.bricks = layout.flatMap((row, r) =>
      [...row].flatMap((char, c) =>
        char === '.'
          ? []
          : [
              {
                x: GAP + c * (BRICK_W + GAP),
                y: BRICKS_TOP + r * (BRICK_H + GAP),
                hits: Number(char),
                color: ROW_COLORS[r % ROW_COLORS.length]!,
              },
            ],
      ),
    );
    this.powerUps = [];
    this.startServe();
  }

  private startServe() {
    this.serving = true;
    this.wideTime = 0;
    this.balls = [{ x: this.paddleX, y: PADDLE_Y - RADIUS, vx: 0, vy: 0 }];
  }

  update(dt: number, input: Input) {
    this.time += dt;
    this.particles.update(dt);
    if (this.isOver) return;

    this.wideTime = Math.max(0, this.wideTime - dt);
    const move = Number(input.right) - Number(input.left);
    const half = this.paddleWidth / 2;
    this.paddleX = Math.min(WIDTH - half, Math.max(half, this.paddleX + move * PADDLE_SPEED * dt));

    if (this.serving) {
      const ball = this.balls[0]!;
      ball.x = this.paddleX;
      if (input.action) {
        this.serving = false;
        const angle = (this.ctx.random() - 0.5) * 0.9;
        ball.vx = Math.sin(angle) * this.ballSpeed;
        ball.vy = -Math.cos(angle) * this.ballSpeed;
        this.ctx.play('shoot');
      }
      return;
    }

    for (const ball of this.balls) this.moveBall(ball, dt);
    this.balls = this.balls.filter((ball) => ball.y < HEIGHT + RADIUS);
    this.movePowerUps(dt);

    if (this.bricks.length === 0) {
      this.score += 100 * this.level;
      this.level++;
      this.ctx.play('levelUp');
      this.loadLevel();
    } else if (this.balls.length === 0) {
      this.lives--;
      if (this.lives === 0) {
        this.isOver = true;
        this.ctx.play('lose');
      } else {
        this.ctx.play('explode');
        this.startServe();
      }
    }
  }

  private moveBall(ball: Ball, dt: number) {
    // Se mueve un eje cada vez para saber por qué lado golpea al ladrillo.
    ball.x += ball.vx * dt;
    if (ball.x < RADIUS || ball.x > WIDTH - RADIUS) {
      ball.x = Math.min(WIDTH - RADIUS, Math.max(RADIUS, ball.x));
      ball.vx *= -1;
      this.ctx.play('bounce');
    }
    if (this.hitBrick(ball)) {
      ball.vx *= -1;
      ball.x += ball.vx * dt;
    }

    ball.y += ball.vy * dt;
    if (ball.y < HUD_HEIGHT + RADIUS) {
      ball.y = HUD_HEIGHT + RADIUS;
      ball.vy = Math.abs(ball.vy);
      this.ctx.play('bounce');
    }
    if (this.hitBrick(ball)) {
      ball.vy *= -1;
      ball.y += ball.vy * dt;
    }

    const reach = this.paddleWidth / 2 + RADIUS;
    const offset = ball.x - this.paddleX;
    if (
      ball.vy > 0 &&
      ball.y >= PADDLE_Y - RADIUS &&
      ball.y <= PADDLE_Y + 14 &&
      Math.abs(offset) <= reach
    ) {
      // El punto de contacto decide el ángulo de salida: así se puede apuntar.
      const angle = (offset / reach) * 1.05;
      ball.vx = Math.sin(angle) * this.ballSpeed;
      ball.vy = -Math.cos(angle) * this.ballSpeed;
      ball.y = PADDLE_Y - RADIUS;
      this.ctx.play('bounce');
    }
  }

  private hitBrick(ball: Ball): boolean {
    const index = this.bricks.findIndex(
      (b) =>
        ball.x + RADIUS > b.x &&
        ball.x - RADIUS < b.x + BRICK_W &&
        ball.y + RADIUS > b.y &&
        ball.y - RADIUS < b.y + BRICK_H,
    );
    if (index < 0) return false;
    const brick = this.bricks[index]!;
    brick.hits--;
    this.score += 10 * this.level;
    this.ctx.play('hit');
    if (brick.hits === 0) {
      this.bricks.splice(index, 1);
      const x = brick.x + BRICK_W / 2;
      const y = brick.y + BRICK_H / 2;
      this.particles.burst(x, y, brick.color);
      if (this.ctx.random() < 0.16) {
        const roll = this.ctx.random();
        this.powerUps.push({ x, y, kind: roll < 0.48 ? 'wide' : roll < 0.9 ? 'multi' : 'life' });
      }
    }
    return true;
  }

  private movePowerUps(dt: number) {
    this.powerUps = this.powerUps.filter((power) => {
      power.y += 130 * dt;
      const caught =
        power.y > PADDLE_Y - 12 &&
        power.y < PADDLE_Y + 20 &&
        Math.abs(power.x - this.paddleX) < this.paddleWidth / 2 + 14;
      if (caught) this.applyPower(power.kind);
      return !caught && power.y < HEIGHT + 20;
    });
  }

  private applyPower(kind: PowerKind) {
    this.ctx.play('power');
    this.score += 25;
    if (kind === 'wide') this.wideTime = 12;
    else if (kind === 'life') this.lives++;
    else {
      const source = this.balls[0];
      if (!source || this.balls.length > 6) return;
      const base = Math.atan2(source.vy, source.vx);
      for (const turn of [-0.4, 0.4]) {
        this.balls.push({
          x: source.x,
          y: source.y,
          vx: Math.cos(base + turn) * this.ballSpeed,
          vy: Math.sin(base + turn) * this.ballSpeed,
        });
      }
    }
  }

  autopilot(): Input {
    const lowest = this.balls.reduce<Ball | null>(
      (best, ball) => (ball.vy >= 0 && (!best || ball.y > best.y) ? ball : best),
      null,
    );
    const target = (lowest?.x ?? WIDTH / 2) + Math.sin(this.time * 1.7) * 26;
    return {
      ...IDLE_INPUT,
      left: target < this.paddleX - 8,
      right: target > this.paddleX + 8,
      action: this.serving,
    };
  }

  draw(ctx: CanvasRenderingContext2D) {
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, '#1b0733');
    sky.addColorStop(1, '#050210');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    for (const brick of this.bricks) {
      withGlow(ctx, brick.color, 8, () => fillRound(ctx, brick.x, brick.y, BRICK_W, BRICK_H, 4));
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.fillRect(brick.x + 4, brick.y + 3, BRICK_W - 8, 3);
      if (brick.hits > 1) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(brick.x + 3, brick.y + 3, BRICK_W - 6, BRICK_H - 6);
      }
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const power of this.powerUps) {
      const look = POWER_LOOK[power.kind];
      withGlow(ctx, look.color, 14, () => fillRound(ctx, power.x - 17, power.y - 10, 34, 20, 10));
      ctx.fillStyle = '#0b0420';
      ctx.font = `700 15px ${GAME_FONT}`;
      ctx.fillText(look.label, power.x, power.y + 1);
    }

    const width = this.paddleWidth;
    withGlow(ctx, '#ff8a1f', 18, () =>
      fillRound(ctx, this.paddleX - width / 2, PADDLE_Y, width, 13, 6),
    );
    for (const ball of this.balls) {
      withGlow(ctx, '#ffffff', 16, () => {
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, RADIUS, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    this.particles.draw(ctx);
    if (this.serving && !this.isOver) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `600 20px ${GAME_FONT}`;
      ctx.fillText('Dispara para sacar', WIDTH / 2, 440);
    }
    drawHud(ctx, { score: this.score, level: this.level, lives: this.lives, color: '#ff8a1f' });
  }
}
