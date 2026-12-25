import { GAME_FONT } from '../../engine/draw';
import { noise } from '../../engine/layer';
import {
  APRONS,
  BUMPERS,
  CENTER_X,
  type Lamp,
  LAMPS,
  type Point,
  POSTS,
  SAUCER,
  SLINGS,
  TABLE,
  WALLS,
} from './table';

/** Píxeles por pulgada de la serigrafía. */
const DENSITY = 50;
const { width: W, length: L } = TABLE;
/** El lienzo crece hacia abajo y la mesa hacia el fondo. */
const Y = (y: number) => L - y;

type Ctx = CanvasRenderingContext2D;

function sheet(paint: (ctx: Ctx) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * DENSITY);
  canvas.height = Math.round(L * DENSITY);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(DENSITY, DENSITY);
  ctx.lineJoin = ctx.lineCap = 'round';
  paint(ctx);
  return canvas;
}

function trace(ctx: Ctx, points: readonly Point[]) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, Y(y));
}

function disc(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, Y(y), r, 0, Math.PI * 2);
}

/** Tablero serigrafiado, con las lámparas apagadas y las sombras de cada pieza. */
export const paintPlayfield = () =>
  sheet((ctx) => {
    space(ctx);
    nova(ctx);
    orbitRings(ctx);
    lanes(ctx);
    for (const lamp of LAMPS) insert(ctx, lamp, false);
    shadows(ctx);
    const hole = ctx.createRadialGradient(SAUCER.x, Y(SAUCER.y), 0.2, SAUCER.x, Y(SAUCER.y), 0.68);
    hole.addColorStop(0, '#000000');
    hole.addColorStop(0.85, '#06030f');
    hole.addColorStop(1, '#3a2b66');
    ctx.fillStyle = hole;
    disc(ctx, SAUCER.x, SAUCER.y, 0.68);
    ctx.fill();
  });

const GRID = 6;
const CELL = 170;
/** Radio de cada recorte respecto al de su lámpara: deja sitio al resplandor. */
export const HALO = 1.9;

/** Lugar de una lámpara en la lámina de lámparas encendidas, de 0 a 1 desde arriba. */
export const litCell = (index: number) => ({
  u: (index % GRID) / GRID,
  v: Math.floor(index / GRID) / GRID,
  size: 1 / GRID,
});

/** Las mismas lámparas encendidas, cada una en su casilla para que no tiña a las vecinas. */
export function paintLitLamps(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = GRID * CELL;
  const ctx = canvas.getContext('2d')!;
  LAMPS.forEach((lamp, i) => {
    const { u, v } = litCell(i);
    const zoom = CELL / (lamp.size * HALO * 2);
    ctx.setTransform(zoom, 0, 0, zoom, (u + 0.5 / GRID) * canvas.width, (v + 0.5 / GRID) * canvas.height);
    insert(ctx, { ...lamp, at: [0, L] }, true);
  });
  return canvas;
}

function space(ctx: Ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, L);
  sky.addColorStop(0, '#12072f');
  sky.addColorStop(0.35, '#2a0f63');
  sky.addColorStop(0.65, '#3b1277');
  sky.addColorStop(1, '#120630');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, L);

  let seed = 41;
  const random = () => noise(seed++);
  const clouds = ['#ff2f8f', '#22b6ff', '#8a3dff', '#ff6a3d'];
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 46; i++) {
    const x = random() * W;
    const y = random() * L;
    const r = 1.6 + random() * 4.4;
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, r);
    cloud.addColorStop(0, clouds[i % clouds.length]!);
    cloud.addColorStop(1, 'transparent');
    ctx.globalAlpha = 0.09 + random() * 0.14;
    ctx.fillStyle = cloud;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 620; i++) {
    ctx.globalAlpha = 0.25 + random() * 0.7;
    ctx.beginPath();
    ctx.arc(random() * W, random() * L, 0.012 + random() ** 4 * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

/** Estrella que estalla en el centro: el dibujo principal de la mesa. */
function nova(ctx: Ctx) {
  const x = CENTER_X;
  const y = Y(11.4);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0.3, 0, 18, L);
  ctx.clip();
  const rays = 28;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    const reach = i % 2 ? 7.4 : 10.4;
    const ray = ctx.createRadialGradient(x, y, 1.5, x, y, reach);
    ray.addColorStop(0, i % 2 ? '#ffd23f' : '#ff6a2b');
    ray.addColorStop(0.55, i % 2 ? 'rgb(255 61 129 / 0.75)' : 'rgb(196 40 170 / 0.7)');
    ray.addColorStop(1, 'rgb(90 20 160 / 0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a - 0.09) * reach, y + Math.sin(a - 0.09) * reach);
    ctx.lineTo(x + Math.cos(a + 0.09) * reach, y + Math.sin(a + 0.09) * reach);
    ctx.fill();
  }
  const core = ctx.createRadialGradient(x, y, 0.2, x, y, 3.1);
  core.addColorStop(0, '#fff3c4');
  core.addColorStop(0.35, '#ffc83a');
  core.addColorStop(0.75, '#ff5a2b');
  core.addColorStop(1, '#a01763');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, 3.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 0.09;
  ctx.strokeStyle = '#12062e';
  ctx.stroke();
  ctx.lineWidth = 0.05;
  ctx.strokeStyle = '#ffe9a8';
  for (const r of [3.2, 5.1]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.font = '400 1.75px Monoton, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 0.3;
  ctx.strokeStyle = '#2a0733';
  ctx.strokeText('NOVA', x, y + 0.1);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('NOVA', x, y + 0.1);
  ctx.restore();
}

function orbitRings(ctx: Ctx) {
  const x = CENTER_X;
  const y = 32;
  const planet = ctx.createRadialGradient(x - 1.6, Y(y) - 1.8, 0.4, x, Y(y), 4.9);
  planet.addColorStop(0, '#4fd8ff');
  planet.addColorStop(0.45, '#2b54d6');
  planet.addColorStop(1, '#1a0f55');
  ctx.fillStyle = planet;
  disc(ctx, x, y, 4.6);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 0.34;
  for (let i = 0; i < 9; i++) {
    ctx.strokeStyle = i % 2 ? '#9ff0ff' : '#ff5fb0';
    ctx.beginPath();
    ctx.ellipse(x, Y(y) - 5 + i * 1.25, 6, 0.8, -0.18, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.lineWidth = 0.13;
  ctx.strokeStyle = '#12062e';
  disc(ctx, x, y, 4.6);
  ctx.stroke();
  for (const [r, color] of [[4.85, '#ffd23f'], [5.12, '#ff3d81']] as const) {
    ctx.strokeStyle = color;
    disc(ctx, x, y, r);
    ctx.stroke();
  }
  for (const bumper of BUMPERS) {
    ctx.fillStyle = '#160a3a';
    disc(ctx, bumper.at[0], bumper.at[1], bumper.radius + 0.42);
    ctx.fill();
    ctx.lineWidth = 0.12;
    ctx.strokeStyle = bumper.color;
    ctx.stroke();
  }
}

function lanes(ctx: Ctx) {
  const chevrons = (x: number, from: number, to: number, half: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.17;
    for (let y = from, i = 0; y < to; y += 0.95, i++) {
      ctx.globalAlpha = 0.45 + 0.4 * (((i * 2) % 5) / 4);
      trace(ctx, [[x - half, y], [x, y + 0.5], [x + half, y]]);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
  const band = (points: readonly Point[], width: number, color: string, alpha: number) => {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    trace(ctx, points);
    ctx.stroke();
    ctx.globalAlpha = 1;
  };
  for (const side of [0, 1]) {
    const X = (x: number) => (side ? CENTER_X * 2 - x : x);
    band([[X(1.2), 20.4], [X(1.2), 32]], 1.7, '#0c1f63', 0.75);
    chevrons(X(1.2), 23.2, 29.5, 0.5, '#22e6ff');
    band([[X(4.9), 22.2], [X(4.9), 27]], 2.1, '#0b4a3c', 0.8);
    band([[X(5.55), 17], [X(4.9), 23]], 0.14, '#5dff9b', 0.9);
    // Los laterales avisan del peligro; el carril interior devuelve la bola a la pala.
    band([[X(1.05), 6.2], [X(1.05), 13.6]], 1.35, '#8e0f2e', 0.7);
    band([[X(2.85), 9.6], [X(2.85), 13.6]], 1.35, '#0e5f58', 0.7);
    ctx.font = `700 0.52px ${GAME_FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2000', X(1.05), Y(8.4));
    ctx.fillText('500', X(2.85), Y(10.2));
  }
  ctx.fillStyle = '#0b0624';
  ctx.fillRect(18.5, 0, W, L);
  chevrons(19.2, 7.5, 30, 0.42, '#ff8a1f');
}

function insert(ctx: Ctx, lamp: Lamp, lit: boolean) {
  const { size, color, label } = lamp;
  ctx.save();
  ctx.translate(lamp.at[0], Y(lamp.at[1]));
  if (lit) {
    const halo = ctx.createRadialGradient(0, 0, size * 0.5, 0, 0, size * (HALO - 0.05));
    halo.addColorStop(0, color);
    halo.addColorStop(1, 'transparent');
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = halo;
    ctx.fillRect(-size * HALO, -size * HALO, size * HALO * 2, size * HALO * 2);
    ctx.globalAlpha = 1;
  }
  ctx.save();
  ctx.rotate(((lamp.angle ?? 0) * Math.PI) / 180);
  const outline = new Path2D();
  if (lamp.shape === 'circle') outline.arc(0, 0, size, 0, Math.PI * 2);
  else if (lamp.shape === 'bar') outline.roundRect(-size, -0.24, size * 2, 0.48, 0.2);
  else {
    outline.moveTo(0, -size);
    outline.lineTo(size * 0.72, size * 0.72);
    outline.lineTo(0, size * 0.4);
    outline.lineTo(-size * 0.72, size * 0.72);
    outline.closePath();
  }
  ctx.fillStyle = '#0c0620';
  ctx.fill(outline);
  ctx.save();
  ctx.clip(outline);
  const fill = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
  if (lit) {
    fill.addColorStop(0, '#ffffff');
    fill.addColorStop(0.45, color);
    fill.addColorStop(1, color);
  } else {
    fill.addColorStop(0, color);
    fill.addColorStop(1, '#1a1033');
  }
  ctx.globalAlpha = lit ? 1 : 0.5;
  ctx.fillStyle = fill;
  ctx.fillRect(-size, -size, size * 2, size * 2);
  // Facetas del plástico
  ctx.globalAlpha = lit ? 0.3 : 0.14;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 0.03;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * size, Math.sin(a) * size);
    ctx.stroke();
  }
  ctx.restore();
  ctx.lineWidth = 0.08;
  ctx.strokeStyle = lit ? '#ffffff' : '#0c0620';
  ctx.stroke(outline);
  ctx.restore();
  if (label) {
    const fit = Math.min(size * 1.15, (size * 2.9) / label.length);
    ctx.font = `700 ${fit}px ${GAME_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = lit ? '#1a0826' : '#ffffff';
    ctx.fillText(label, 0, fit * 0.06);
  }
  ctx.restore();
}

/** Sombras suaves que apoyan las piezas sobre el tablero. */
function shadows(ctx: Ctx) {
  ctx.save();
  ctx.shadowColor = 'rgb(0 0 0 / 0.85)';
  ctx.shadowBlur = 0.55 * DENSITY;
  ctx.shadowOffsetY = 0.22 * DENSITY;
  ctx.strokeStyle = '#07031a';
  ctx.fillStyle = '#07031a';
  for (const wall of WALLS) {
    ctx.lineWidth = wall.radius * 2;
    trace(ctx, wall.points);
    ctx.stroke();
  }
  for (const triangle of SLINGS) {
    trace(ctx, triangle);
    ctx.closePath();
    ctx.lineWidth = 0.4;
    ctx.stroke();
    ctx.fill();
  }
  for (const apron of APRONS) {
    trace(ctx, apron);
    ctx.fill();
  }
  for (const post of POSTS) {
    disc(ctx, post.at[0], post.at[1], post.radius);
    ctx.fill();
  }
  for (const bumper of BUMPERS) {
    disc(ctx, bumper.at[0], bumper.at[1], bumper.radius);
    ctx.fill();
  }
  ctx.restore();
}
