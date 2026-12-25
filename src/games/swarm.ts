import { drawHud, HUD_HEIGHT, withGlow } from '../engine/draw';
import { Particles } from '../engine/particles';
import {
  type Game,
  type GameContext,
  HEIGHT,
  IDLE_INPUT,
  type Input,
  WIDTH,
} from '../engine/types';

const SHIP_Y = 590;
const SHIP_SPEED = 330;
const FIRE_DELAY = 0.24;
const COLS = 7;
const PIXEL = 3;

/** Sprites de 11 columnas; `#` es un píxel encendido. */
const SPRITES = [
  ['..#.....#..', '...#...#...', '..#######..', '.##.###.##.', '###########', '#.#######.#', '#.#.....#.#', '...##.##...'],
  ['....###....', '..#######..', '.#########.', '###..#..###', '###########', '..##...##..', '.##.###.##.', '##.......##'],
  ['...#...#...', '#..#...#..#', '#.#######.#', '###.###.###', '###########', '.#########.', '..#.....#..', '.#.......#.'],
];
const COLORS = ['#ff4df0', '#ffb03d', '#4de8ff'];
const SHIP = ['.....#.....', '....###....', '....###....', '.#..###..#.', '.#.#####.#.', '###########', '###########', '##..#.#..##'];

interface Alien {
  col: number;
  row: number;
  kind: number;
  x: number;
  y: number;
  /** Segundos desde que se lanzó en picado, o null si sigue en formación. */
  dive: number | null;
  diveX: number;
  diveY: number;
}
interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export class Swarm implements Game {
  score = 0;
  isOver = false;
  level = 1;
  lives = 3;
  shipX = WIDTH / 2;
  aliens: Alien[] = [];
  shots: Shot[] = [];
  bombs: Shot[] = [];

  private time = 0;
  private cooldown = 0;
  private diveTimer = 2;
  private shield = 0;
  private readonly particles = new Particles();
  private readonly stars = Array.from({ length: 60 }, (_, i) => ({
    x: (i * 97) % WIDTH,
    y: (i * 211) % HEIGHT,
    speed: 20 + (i % 4) * 22,
  }));

  constructor(private readonly ctx: GameContext) {
    this.spawnWave();
  }

  private spawnWave() {
    const rows = Math.min(5, 2 + this.level);
    this.aliens = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < COLS; col++) {
        this.aliens.push({
          col,
          row,
          kind: (row + this.level - 1) % SPRITES.length,
          x: 0,
          y: -100,
          dive: null,
          diveX: 0,
          diveY: 0,
        });
      }
    }
    this.diveTimer = 2;
    for (const alien of this.aliens) this.moveInFormation(alien);
  }

  private moveInFormation(alien: Alien) {
    const spread = 54 + Math.sin(this.time * 1.3) * 5;
    const sway = Math.sin(this.time * 0.8) * 36;
    alien.x = WIDTH / 2 + (alien.col - (COLS - 1) / 2) * spread + sway;
    alien.y = 92 + alien.row * 42 + Math.sin(this.time * 2 + alien.col) * 5;
  }

  update(dt: number, input: Input) {
    this.time += dt;
    this.particles.update(dt);
    for (const star of this.stars) star.y = (star.y + star.speed * dt) % HEIGHT;
    if (this.isOver) return;

    this.shield = Math.max(0, this.shield - dt);
    this.cooldown = Math.max(0, this.cooldown - dt);
    const move = Number(input.right) - Number(input.left);
    this.shipX = Math.min(WIDTH - 20, Math.max(20, this.shipX + move * SHIP_SPEED * dt));
    if (input.action && this.cooldown === 0) {
      this.cooldown = FIRE_DELAY;
      this.shots.push({ x: this.shipX, y: SHIP_Y - 16, vx: 0, vy: -620 });
      this.ctx.play('shoot');
    }

    this.moveAliens(dt);
    for (const shot of [...this.shots, ...this.bombs]) {
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
    }
    this.resolveHits();

    if (!this.isOver && this.aliens.length === 0) {
      this.level++;
      this.score += 100;
      this.bombs = [];
      this.ctx.play('levelUp');
      this.spawnWave();
    }
  }

  private moveAliens(dt: number) {
    this.diveTimer -= dt;
    if (this.diveTimer <= 0) {
      this.diveTimer = Math.max(0.55, 2.1 - this.level * 0.2) * (0.6 + this.ctx.random() * 0.8);
      const waiting = this.aliens.filter((alien) => alien.dive === null);
      const diver = waiting[Math.floor(this.ctx.random() * waiting.length)];
      if (diver) {
        diver.dive = 0;
        diver.diveX = diver.x;
        diver.diveY = diver.y;
        this.dropBomb(diver);
      }
    }

    for (const alien of this.aliens) {
      if (alien.dive === null) {
        this.moveInFormation(alien);
        continue;
      }
      const before = alien.dive;
      alien.dive += dt;
      const speed = 170 + this.level * 14;
      alien.diveX += Math.sign(this.shipX - alien.diveX) * Math.min(70, speed * 0.4) * dt;
      alien.diveY += speed * dt;
      alien.x = alien.diveX + Math.sin(alien.dive * 4) * 44;
      alien.y = alien.diveY;
      if (before < 1 && alien.dive >= 1) this.dropBomb(alien);
      if (alien.y > HEIGHT + 30) alien.dive = null;
    }
  }

  private dropBomb(alien: Alien) {
    const speed = 210 + this.level * 12;
    const angle = Math.atan2(this.shipX - alien.x, SHIP_Y - alien.y);
    const limited = Math.max(-0.5, Math.min(0.5, angle));
    this.bombs.push({
      x: alien.x,
      y: alien.y + 12,
      vx: Math.sin(limited) * speed,
      vy: Math.cos(limited) * speed,
    });
  }

  private resolveHits() {
    this.shots = this.shots.filter((shot) => {
      if (shot.y < HUD_HEIGHT) return false;
      const index = this.aliens.findIndex(
        (a) => Math.abs(a.x - shot.x) < 19 && Math.abs(a.y - shot.y) < 16,
      );
      if (index < 0) return true;
      const [alien] = this.aliens.splice(index, 1);
      this.score += (alien!.dive === null ? 20 : 50) * this.level;
      this.particles.burst(alien!.x, alien!.y, COLORS[alien!.kind]!, 14);
      this.ctx.play('hit');
      return false;
    });
    this.bombs = this.bombs.filter((bomb) => bomb.y < HEIGHT + 10);
    if (this.shield > 0) return;

    const bomb = this.bombs.findIndex(
      (b) => Math.abs(b.x - this.shipX) < 16 && Math.abs(b.y - SHIP_Y) < 14,
    );
    const crash = this.aliens.findIndex(
      (a) => Math.abs(a.x - this.shipX) < 28 && Math.abs(a.y - SHIP_Y) < 22,
    );
    if (bomb < 0 && crash < 0) return;
    if (crash >= 0) this.aliens.splice(crash, 1);
    this.bombs = [];
    this.lives--;
    this.shield = 2;
    this.particles.burst(this.shipX, SHIP_Y, '#4de8ff', 30);
    if (this.lives === 0) {
      this.isOver = true;
      this.ctx.play('lose');
    } else {
      this.ctx.play('explode');
    }
  }

  autopilot(): Input {
    const threat = this.bombs.find((b) => b.y > 380 && Math.abs(b.x - this.shipX) < 34);
    const prey = [...this.aliens].sort((a, b) => b.y - a.y)[0];
    let target = prey?.x ?? WIDTH / 2;
    if (threat) target = this.shipX + (threat.x > this.shipX ? -80 : 80);
    return {
      ...IDLE_INPUT,
      left: target < this.shipX - 7,
      right: target > this.shipX + 7,
      action: true,
    };
  }

  private drawSprite(
    ctx: CanvasRenderingContext2D,
    sprite: string[],
    x: number,
    y: number,
    color: string,
  ) {
    const left = Math.round(x - (sprite[0]!.length * PIXEL) / 2);
    const top = Math.round(y - (sprite.length * PIXEL) / 2);
    withGlow(ctx, color, 9, () => {
      ctx.beginPath();
      sprite.forEach((row, r) => {
        for (let c = 0; c < row.length; c++) {
          if (row[c] === '#') ctx.rect(left + c * PIXEL, top + r * PIXEL, PIXEL, PIXEL);
        }
      });
      ctx.fill();
    });
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = '#03041a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    for (const star of this.stars) {
      ctx.fillStyle = star.speed > 60 ? '#c8d4ff' : '#4a5590';
      ctx.fillRect(star.x, star.y, 2, 2);
    }
    for (const alien of this.aliens) {
      this.drawSprite(ctx, SPRITES[alien.kind]!, alien.x, alien.y, COLORS[alien.kind]!);
    }
    withGlow(ctx, '#ffffff', 10, () => {
      for (const shot of this.shots) ctx.fillRect(shot.x - 2, shot.y - 8, 4, 14);
    });
    withGlow(ctx, '#ff5a4d', 10, () => {
      for (const bomb of this.bombs) {
        ctx.beginPath();
        ctx.arc(bomb.x, bomb.y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    const visible = this.shield === 0 || Math.floor(this.time * 12) % 2 === 0;
    if (!this.isOver && visible) this.drawSprite(ctx, SHIP, this.shipX, SHIP_Y, '#4de8ff');
    this.particles.draw(ctx);
    drawHud(ctx, { score: this.score, level: this.level, lives: this.lives, color: '#4de8ff' });
  }
}
