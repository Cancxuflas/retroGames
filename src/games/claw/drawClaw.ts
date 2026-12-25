import { GAME_FONT } from '../../engine/draw';
import { HEIGHT, WIDTH } from '../../engine/types';
import { center, DISPLAY, type Dots, drawDots, number, right, widthOf, write } from '../dotMatrix';
import type { Claw } from './claw';
import { BOX, CHUTE, FINGER, fingerHeading, fingerPoint, FINGERS, HUB_RADIUS, RAIL } from './machine';

type Ctx = CanvasRenderingContext2D;

function compose(game: Claw): Dots {
  const dots = new Uint8Array(DISPLAY.columns * DISPLAY.rows);
  const blink = game.time % 0.5 < 0.32;
  if (game.phase === 'over') {
    center(dots, 'FIN DE PARTIDA', 3, 1, 2);
    center(dots, number(game.score), 14, 2);
    return dots;
  }
  if (game.messageTime > 0) {
    const text = game.message.toUpperCase();
    const scale = widthOf(text, 2) <= DISPLAY.columns - 4 ? 2 : 1;
    if (blink) center(dots, text, scale === 2 ? 9 : 12, scale);
    return dots;
  }
  center(dots, number(game.score), 4, 2);
  const seconds = Math.ceil(game.timeLeft);
  write(dots, game.phase === 'aim' && game.tries === 1 ? 'EL ÚLTIMO' : `INTENTOS ${game.tries}`, 1, 23, 1, 2);
  if (game.phase === 'aim') right(dots, `0:${String(seconds).padStart(2, '0')}`, 23, seconds <= 6 && !blink ? 1 : 3);
  else if (blink) right(dots, 'SUERTE', 23);
  return dots;
}

export const drawClawDisplay = (ctx: Ctx, game: Claw) => drawDots(ctx, compose(game));

const FRONT = { x: WIDTH / 2, floor: 408, scale: 4.5 } as const;
const PLAN = { x: WIDTH / 2, y: 532, scale: 3.3 } as const;

/** Los peluches como bolas de su color, de las más lejanas a las más cercanas. */
function drawPlushes(ctx: Ctx, game: Claw, depth: 1 | 2, sign: number, place: (x: number, y: number, z: number) => [number, number], scale: number) {
  const balls = game.bodies.flatMap((body) => game.physics.balls(body).map((ball) => ({ ball, color: body.kind.color })));
  balls.sort((a, b) => sign * (a.ball[depth] - b.ball[depth]));
  for (const { ball: [x, y, z, r], color } of balls) {
    const [px, py] = place(x, y, z);
    ctx.beginPath();
    ctx.arc(px, py, r * scale, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgb(255 255 255 / 0.22)';
    ctx.stroke();
  }
}

/** Sin 3D, la urna se ve de frente y, debajo, desde arriba: así se calcula el fondo. */
export function drawClaw(ctx: Ctx, game: Claw) {
  const { pincer, trolley } = game;
  ctx.fillStyle = '#140a2e';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const s = FRONT.scale;
  const front = (x: number, y: number): [number, number] => [FRONT.x + x * s, FRONT.floor - y * s];
  const t = PLAN.scale;
  const plan = (x: number, _: number, z: number): [number, number] => [PLAN.x + x * t, PLAN.y + z * t];

  ctx.fillStyle = '#3b1d6e';
  ctx.fillRect(FRONT.x - BOX.x * s, FRONT.floor - BOX.height * s, BOX.x * 2 * s, BOX.height * s);
  ctx.fillStyle = '#2b1552';
  ctx.fillRect(PLAN.x - BOX.x * t, PLAN.y - BOX.z * t, BOX.x * 2 * t, BOX.z * 2 * t);
  ctx.fillStyle = '#07030f';
  ctx.fillRect(PLAN.x - BOX.x * t, PLAN.y + CHUTE.back * t, (CHUTE.right + BOX.x) * t, (BOX.z - CHUTE.back) * t);

  ctx.save();
  ctx.beginPath();
  ctx.rect(FRONT.x - BOX.x * s, 0, BOX.x * 2 * s, FRONT.floor);
  ctx.clip();
  drawPlushes(ctx, game, 2, 1, front, s);
  ctx.restore();
  drawPlushes(ctx, game, 1, 1, plan, t);

  // Murete del hueco
  ctx.fillStyle = 'rgb(47 214 224 / 0.25)';
  ctx.fillRect(FRONT.x - BOX.x * s, FRONT.floor - CHUTE.wall * s, (CHUTE.right + BOX.x) * s, CHUTE.wall * s);
  ctx.fillStyle = '#ffffff';
  ctx.font = `600 15px ${GAME_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Premios', FRONT.x + ((CHUTE.right - BOX.x) / 2) * s, FRONT.floor - 12);

  // Cable, campana y dedos
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = '#d8dcec';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(...front(trolley.x, RAIL));
  ctx.lineTo(...front(pincer.x, pincer.y));
  ctx.stroke();
  ctx.lineWidth = 7;
  for (let f = 0; f < FINGERS; f++) {
    const heading = fingerHeading(f);
    ctx.beginPath();
    for (let j = 0; j < FINGER.length; j++) {
      const [r, y] = fingerPoint(j, pincer.angles[f]!);
      ctx.lineTo(...front(pincer.x + Math.cos(heading) * r, pincer.y + y));
    }
    ctx.stroke();
  }
  ctx.fillStyle = '#ff5fa8';
  ctx.beginPath();
  ctx.arc(...front(pincer.x, pincer.y), HUB_RADIUS * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ff5fa8';
  ctx.beginPath();
  ctx.arc(...plan(pincer.x, 0, pincer.z), 9 * t, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#2fd6e0';
  ctx.strokeRect(FRONT.x - BOX.x * s, FRONT.floor - BOX.height * s, BOX.x * 2 * s, BOX.height * s);
  ctx.strokeRect(PLAN.x - BOX.x * t, PLAN.y - BOX.z * t, BOX.x * 2 * t, BOX.z * 2 * t);

  ctx.textBaseline = 'middle';
  ctx.font = `700 22px ${GAME_FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText(game.score.toLocaleString('es-ES'), 14, 28);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(game.messageTime > 0 ? game.message : `Intentos: ${game.tries}`, WIDTH / 2, 28);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${Math.ceil(game.timeLeft)} s`, WIDTH - 14, 28);
  ctx.textBaseline = 'alphabetic';
}
