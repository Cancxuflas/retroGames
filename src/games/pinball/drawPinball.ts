import { HALO, litCell, paintLitLamps, paintPlayfield } from './art';
import { DISPLAY_SCREEN } from '../dotMatrix';
import { drawDisplay, PINBALL_SCREEN } from './display';
import type { Pinball } from './pinball';
import {
  BALL_RADIUS,
  BUMPERS,
  DROPS,
  FLIPPER,
  GATES,
  LAMPS,
  PLUNGER,
  type Point,
  POSTS,
  RAILS,
  SLINGS,
  SPINNER,
  STANDUPS,
  TABLE,
  WALLS,
} from './table';

let layers: { base: HTMLCanvasElement; lit: HTMLCanvasElement } | null = null;

const HEADER = 92;
const SCALE = (PINBALL_SCREEN.height - HEADER) / TABLE.length;
const LEFT = (PINBALL_SCREEN.width - TABLE.width * SCALE) / 2;

/** Vista cenital en 2D, para los navegadores que no pueden mostrar la mesa en 3D. */
export function drawPinball(ctx: CanvasRenderingContext2D, game: Pinball) {
  layers ??= { base: paintPlayfield(), lit: paintLitLamps() };
  const { base, lit } = layers;
  ctx.fillStyle = '#07031a';
  ctx.fillRect(0, 0, PINBALL_SCREEN.width, PINBALL_SCREEN.height);
  ctx.save();
  ctx.translate((PINBALL_SCREEN.width - 340) / 2, 4);
  ctx.scale(340 / DISPLAY_SCREEN.width, 340 / DISPLAY_SCREEN.width);
  drawDisplay(ctx, game);
  ctx.restore();

  ctx.save();
  ctx.translate(LEFT + game.shove.x * 3, HEADER - game.shove.y * 3);
  ctx.scale(SCALE, SCALE);
  ctx.drawImage(base, 0, 0, TABLE.width, TABLE.length);
  for (const [i, lamp] of LAMPS.entries()) {
    const level = game.lampLevel(lamp.id);
    if (level === 0) continue;
    const r = lamp.size * HALO;
    const x = lamp.at[0] - r;
    const y = TABLE.length - lamp.at[1] - r;
    ctx.globalAlpha = level;
    const cell = litCell(i);
    const side = cell.size * lit.width;
    ctx.drawImage(lit, cell.u * lit.width, cell.v * lit.height, side, side, x, y, r * 2, r * 2);
  }
  ctx.globalAlpha = 1;
  // A partir de aquí se dibuja en coordenadas de la mesa.
  ctx.translate(0, TABLE.length);
  ctx.scale(1, -1);
  ctx.lineCap = ctx.lineJoin = 'round';
  parts(ctx, game);
  ctx.restore();
}

function parts(ctx: CanvasRenderingContext2D, game: Pinball) {
  const line = (points: readonly (readonly number[])[], width: number, color: string) => {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x!, y!);
    ctx.stroke();
  };
  const disc = ([x, y]: Point, r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const wall of WALLS) line(wall.points, wall.radius * 2, '#b9b4d6');
  for (const gate of GATES) line(gate, 0.1, '#ff8a1f');
  for (const post of POSTS) disc(post.at, post.radius, '#f4efff');
  SLINGS.forEach(([a, b, c], i) => line([a, b, c, a], 0.4, game.slingFlash[i] ? '#ffffff' : '#ff3d81'));
  DROPS.forEach((drop, i) => {
    if (!game.physics.dropsDown[i]) line(drop, 0.3, '#5dff9b');
  });
  for (const stand of STANDUPS) line(stand, 0.3, '#c06bff');
  BUMPERS.forEach((bumper, i) => {
    disc(bumper.at, bumper.radius, '#f4efff');
    disc(bumper.at, bumper.radius * 0.78, game.bumperFlash[i] ? '#ffffff' : bumper.color);
  });
  const spin = Math.abs(Math.cos(game.spinnerAngle)) * 0.4 + 0.08;
  line([[SPINNER.x - 0.7, SPINNER.y], [SPINNER.x + 0.7, SPINNER.y]], spin, '#ffd23f');
  line([[PLUNGER.x, 0], [PLUNGER.x, PLUNGER.y - game.pull * PLUNGER.travel]], 0.4, '#b9b4d6');
  for (const { pivot, side, angle } of game.physics.flippers) {
    const tip: Point = [
      pivot[0] + Math.cos(angle) * FLIPPER.length * side,
      pivot[1] + Math.sin(angle) * FLIPPER.length,
    ];
    line([pivot, tip], (FLIPPER.base + FLIPPER.tip) * 1, '#ff8a1f');
    disc(pivot, FLIPPER.base, '#ffd23f');
  }
  ctx.globalAlpha = 0.5;
  for (const rail of RAILS) line(rail.points, 0.9, '#8fe9ff');
  ctx.globalAlpha = 1;
  for (const ball of game.physics.balls) {
    disc([ball.x, ball.y], BALL_RADIUS, '#8d8ba6');
    disc([ball.x - 0.15, ball.y + 0.17], BALL_RADIUS * 0.45, '#ffffff');
  }
}
