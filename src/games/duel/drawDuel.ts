import { GAME_FONT, withGlow } from '../../engine/draw';
import { LANDSCAPE } from '../../engine/types';
import { drawBody, drawFighter } from './drawFighter';
import type { Duel, Projectile, Spark } from './duel';
import { type Fighter, MAX_METER, VIEW_WIDTH } from './fighter';
import { POSES } from './poses';
import { type Character, PLAYABLE, ROSTER } from './roster';
import { drawStage, FLOOR } from './stage';

const { width: W, height: H } = LANDSCAPE;
const TITLE_FONT = `Monoton, ${GAME_FONT}`;

function text(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  size: number,
  color = '#ffffff',
  align: CanvasTextAlign = 'left',
) {
  ctx.font = `700 ${size}px ${GAME_FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.2;
  ctx.strokeStyle = '#0a0616';
  ctx.strokeText(value, x, y);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function banner(ctx: CanvasRenderingContext2D, value: string, y: number, color: string, age: number) {
  const pop = 1 + Math.max(0, 0.22 - age) * 4;
  ctx.save();
  ctx.translate(W / 2, y);
  ctx.scale(pop, pop);
  ctx.transform(1, 0, -0.16, 1, 0, 0);
  ctx.shadowColor = color;
  ctx.shadowBlur = 24;
  text(ctx, value, 0, 0, 66, '#fff6df', 'center');
  ctx.restore();
}

export function drawDuel(ctx: CanvasRenderingContext2D, duel: Duel) {
  const { fighters, camera, time } = duel;
  ctx.save();
  if (duel.shake > 0.5) {
    ctx.translate(Math.sin(time * 90) * duel.shake * 0.6, Math.cos(time * 77) * duel.shake * 0.45);
  }
  // La cámara abarca VIEW_WIDTH y se amplía hasta llenar la pantalla.
  const zoom = W / VIEW_WIDTH;
  ctx.translate(0, FLOOR);
  ctx.scale(zoom, zoom);
  ctx.translate(0, -FLOOR);
  drawStage(ctx, duel.stage, camera, time);
  if (fighters.some((f) => f.moveId === 'super')) {
    ctx.fillStyle = 'rgb(4 2 16 / .62)';
    ctx.fillRect(-20, 0, W, H);
  }
  // Quien ataca se dibuja delante.
  const order = fighters[1].state === 'attack' ? [0, 1] : [1, 0];
  for (const i of order) drawFighter(ctx, fighters[i]!, camera, FLOOR, time);
  for (const shot of duel.projectiles) {
    drawShot(ctx, shot, fighters[shot.owner].character, camera);
  }
  for (const spark of duel.sparks) drawSpark(ctx, spark, camera);
  ctx.restore();

  drawHud(ctx, duel);
  if (duel.message) banner(ctx, duel.message, 206, duel.rival.energy, duel.clock % 1.1);
  if (duel.phase === 'continue') {
    ctx.fillStyle = 'rgb(4 2 16 / .74)';
    ctx.fillRect(0, 0, W, H);
    banner(ctx, '¿Continuar?', 180, '#ffd84d', 1);
    text(ctx, String(duel.continueCount), W / 2, 266, 72, '#ffd84d', 'center');
    text(ctx, `Pulsa un botón. Te quedan ${duel.continues}`, W / 2, 342, 20, '#ffffff', 'center');
  }
}

function drawShot(ctx: CanvasRenderingContext2D, shot: Projectile, owner: Character, camera: number) {
  const x = shot.x - camera;
  const y = FLOOR - shot.y;
  const side = Math.sign(shot.vx);
  withGlow(ctx, owner.energy, 26, () => {
    for (let i = 5; i >= 0; i--) {
      ctx.globalAlpha = 0.85 - i * 0.14;
      ctx.beginPath();
      const wobble = Math.sin(shot.age * 0.7 + i) * 3;
      ctx.ellipse(x - side * i * 12, y + wobble, 19 - i * 2, 15 - i * 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + side * 3, y, 9 + Math.sin(shot.age) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawSpark(ctx: CanvasRenderingContext2D, spark: Spark, camera: number) {
  const t = spark.age / 18;
  ctx.save();
  ctx.translate(spark.x - camera, FLOOR - spark.y);
  ctx.globalAlpha = 1 - t;
  ctx.shadowColor = spark.color;
  ctx.shadowBlur = 20;
  const radius = spark.size * (0.5 + t * 1.1);
  for (const [scale, color] of [[1, spark.color], [0.55, '#ffffff']] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const long = i % 2 ? 0.34 : i % 4 ? 0.8 : 1.15;
      const a = (i / 16) * Math.PI * 2 + spark.size;
      ctx.lineTo(Math.cos(a) * radius * long * scale, Math.sin(a) * radius * long * scale);
    }
    ctx.fill();
  }
  ctx.strokeStyle = spark.color;
  ctx.lineWidth = 3 * (1 - t);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawHud(ctx: CanvasRenderingContext2D, duel: Duel) {
  const shade = ctx.createLinearGradient(0, 0, 0, 92);
  shade.addColorStop(0, 'rgb(6 3 20 / .82)');
  shade.addColorStop(1, 'rgb(6 3 20 / 0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, 92);
  duel.fighters.forEach((fighter, i) => drawBars(ctx, fighter, i as 0 | 1, duel));
  const seconds = Math.ceil(duel.timeLeft);
  text(ctx, String(seconds), W / 2, 34, 36, seconds <= 10 ? '#ff5a4d' : '#ffffff', 'center');
  text(ctx, duel.score.toLocaleString('es-ES'), W / 2, 66, 15, '#ffd84d', 'center');
}

function drawBars(ctx: CanvasRenderingContext2D, fighter: Fighter, side: 0 | 1, duel: Duel) {
  const { character } = fighter;
  const length = 256;
  ctx.save();
  // El lado derecho es el izquierdo reflejado: las barras se vacían hacia el centro.
  if (side === 1) {
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
  }
  const slab = (x: number, y: number, w: number, h: number, color: string | CanvasGradient) => {
    if (w <= 0) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w + h * 0.4, y + h);
    ctx.lineTo(x + h * 0.4, y + h);
    ctx.fill();
  };
  const share = fighter.health / character.health;
  const shown = fighter.shownHealth / character.health;
  const left = (part: number) => 18 + length * (1 - part);
  slab(15, 19, length + 6, 24, '#ffffff');
  slab(17, 21, length + 2, 20, '#240b1c');
  slab(left(shown), 22, length * shown, 18, '#ffd9a0');
  const fill = ctx.createLinearGradient(0, 22, 0, 40);
  const low = share < 0.28;
  fill.addColorStop(0, low ? '#ff8a6b' : '#d9ff6b');
  fill.addColorStop(1, low ? '#e0261f' : '#21c25a');
  slab(left(share), 22, length * share, 18, fill);

  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(256 - i * 20, 56, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = i < duel.wins[side] ? '#ffd84d' : '#241a3c';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }

  const full = fighter.meter >= MAX_METER;
  const blink = full && Math.floor(duel.time * 8) % 2 === 0;
  slab(16, H - 25, 170, 13, '#0a0616');
  slab(18, H - 23, (166 * fighter.meter) / MAX_METER, 9, blink ? '#ffffff' : character.energy);
  ctx.restore();

  const align = side === 0 ? 'left' : 'right';
  const x = side === 0 ? 22 : W - 22;
  text(ctx, character.name, x, 57, 17, '#ffffff', align);
  if (full) text(ctx, 'Súper lista', x, H - 38, 15, character.energy, align);
  const foe = duel.fighters[side === 0 ? 1 : 0];
  if (foe.combo > 1) {
    text(ctx, `${foe.combo} golpes`, x, 112, 28, '#ffd84d', align);
  }
}

function portrait(ctx: CanvasRenderingContext2D, character: Character, x: number, y: number, facing: 1 | -1, zoom: number, time: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * character.scale * zoom, character.scale * zoom);
  const breath = Math.sin(time * 4) * 2;
  const pose = { ...POSES.idle, lean: POSES.idle.lean + breath };
  drawBody(ctx, character, pose, { time });
  ctx.restore();
}

function backdrop(ctx: CanvasRenderingContext2D, from: string, to: string, time: number) {
  const gradient = ctx.createLinearGradient(0, 0, W, H);
  gradient.addColorStop(0, from);
  gradient.addColorStop(1, to);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgb(255 255 255 / .05)';
  for (let i = -2; i < 14; i++) {
    const x = i * 60 + ((time * 40) % 60);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 26, 0);
    ctx.lineTo(x - 74, H);
    ctx.lineTo(x - 100, H);
    ctx.fill();
  }
}

export function drawSelect(ctx: CanvasRenderingContext2D, duel: Duel) {
  const { cursor, time } = duel;
  const active = ROSTER[cursor]!;
  backdrop(ctx, '#160a3a', '#05030f', time);
  ctx.save();
  ctx.shadowColor = '#ff3b30';
  ctx.shadowBlur = 18;
  ctx.font = `400 34px ${TITLE_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff3e2';
  ctx.fillText('Elige luchador', W / 2, 40);
  ctx.restore();

  ROSTER.slice(0, PLAYABLE).forEach((character, i) => {
    const x = 20 + i * 152;
    const on = i === cursor;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, 78, 144, 252, 10);
    const card = ctx.createLinearGradient(0, 78, 0, 330);
    card.addColorStop(0, character.stage.sky[0]);
    card.addColorStop(1, on ? character.stage.sky[2] : character.stage.sky[1]);
    ctx.fillStyle = card;
    ctx.fill();
    ctx.save();
    ctx.clip();
    if (!on) ctx.globalAlpha = 0.6;
    portrait(ctx, character, x + 68, 318, 1, on ? 1.42 : 1.26, on ? time : 0);
    ctx.restore();
    if (on) {
      ctx.shadowColor = character.energy;
      ctx.shadowBlur = 20;
    }
    ctx.lineWidth = on ? 5 : 2;
    ctx.strokeStyle = on ? character.energy : 'rgb(255 255 255 / .3)';
    ctx.stroke();
    ctx.restore();
  });

  text(ctx, active.name, 22, 364, 32, active.energy);
  text(ctx, active.motto, 22, 398, 18);
  const stats: [string, number][] = [
    ['Vida', (active.health - 60) / 62],
    ['Fuerza', (active.power - 0.7) / 0.5],
    ['Velocidad', (active.speed - 1) / 2.7],
  ];
  stats.forEach(([label, value], i) => {
    const y = 360 + i * 25;
    text(ctx, label, 414, y, 17, '#ffffff', 'right');
    ctx.fillStyle = '#1d1440';
    ctx.fillRect(428, y - 7, 190, 13);
    ctx.fillStyle = active.energy;
    ctx.fillRect(428, y - 7, 190 * value, 13);
  });
  if (Math.floor(time * 2) % 2 === 0) {
    text(ctx, 'Pulsa un botón para empezar', W / 2, 452, 19, '#ffd84d', 'center');
  }
}

export function drawVersus(ctx: CanvasRenderingContext2D, duel: Duel) {
  const [left, right] = duel.fighters.map((fighter) => fighter.character) as [Character, Character];
  const slide = Math.max(0, 1 - duel.clock * 3.4) ** 2 * 420;
  backdrop(ctx, left.stage.sky[1], right.stage.sky[1], duel.time);
  portrait(ctx, left, 160 - slide, 450, 1, 2.05, duel.time);
  portrait(ctx, right, W - 160 + slide, 450, -1, 2.05, duel.time);
  ctx.fillStyle = 'rgb(6 3 20 / .8)';
  ctx.fillRect(0, 372, W, 78);
  text(ctx, left.name, 24 - slide, 402, 32, left.energy);
  text(ctx, right.name, W - 24 + slide, 402, 32, right.energy, 'right');
  text(ctx, right.stage.name, W - 24 + slide, 432, 17, '#ffffff', 'right');
  text(ctx, `Combate ${duel.bout + 1} de ${duel.opponents.length}`, 24 - slide, 432, 17);
  banner(ctx, 'VS', 190, '#ff3b30', duel.clock);
}
