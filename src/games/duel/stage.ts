import { GAME_FONT } from '../../engine/draw';
import { createLayer, noise } from '../../engine/layer';
import { LANDSCAPE } from '../../engine/types';
import { VIEW_WIDTH, WORLD_WIDTH } from './fighter';
import type { Stage } from './roster';

export const FLOOR = 414;
const { width: W, height: H } = LANDSCAPE;
const HORIZON = 340;

interface Layers {
  sky: HTMLCanvasElement;
  far: HTMLCanvasElement;
  near: HTMLCanvasElement;
}
const cache = new Map<string, Layers>();

function skyline(
  ctx: CanvasRenderingContext2D,
  width: number,
  seed: number,
  fill: string,
  light: string,
  tall: number,
) {
  let x = -20;
  for (let i = 0; x < width; i++) {
    const w = 38 + noise(seed + i) * 56;
    const h = tall * (0.45 + noise(seed + i * 3.7) * 0.75);
    ctx.fillStyle = fill;
    ctx.fillRect(x, HORIZON - h, w, h);
    if (noise(seed + i * 5.1) > 0.6) ctx.fillRect(x + w / 2 - 1.5, HORIZON - h - 26, 3, 26);
    ctx.fillStyle = light;
    for (let wy = HORIZON - h + 9; wy < HORIZON - 14; wy += 12) {
      for (let wx = x + 7; wx < x + w - 8; wx += 10) {
        if (noise(wx * 3.1 + wy * 7.7 + seed) > 0.62) ctx.fillRect(wx, wy, 4, 6);
      }
    }
    x += w + noise(seed + i * 9) * 8;
  }
}

function build(stage: Stage): Layers {
  const sky = createLayer(W, HORIZON, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, HORIZON);
    stage.sky.forEach((color, i) => gradient.addColorStop(i / 2, color));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, HORIZON);
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = `rgb(255 255 255 / ${0.2 + noise(i) * 0.6})`;
      ctx.fillRect(noise(i * 2.3) * W, noise(i * 4.9) * 170, 1.6, 1.6);
    }
    // Sol retro a rayas
    ctx.save();
    ctx.beginPath();
    ctx.arc(VIEW_WIDTH / 2, 226, 92, 0, Math.PI * 2);
    ctx.clip();
    const sun = ctx.createLinearGradient(0, 134, 0, 318);
    sun.addColorStop(0, '#fff3c4');
    sun.addColorStop(1, stage.sky[2]);
    ctx.fillStyle = sun;
    for (let y = 134, i = 0; y < 318; i++) {
      const band = Math.max(5, 34 - i * 4);
      ctx.fillRect(0, y, W, band);
      y += band + 2 + i * 0.9;
    }
    ctx.restore();
  });

  const farWidth = W + 90;
  const far = createLayer(farWidth, HORIZON, (ctx) => {
    ctx.globalAlpha = 0.75;
    skyline(ctx, farWidth, 3, stage.sky[1], 'rgb(255 235 190 / .35)', 130);
    ctx.globalAlpha = 1;
    skyline(ctx, farWidth, 41, stage.sky[0], 'rgb(255 225 150 / .7)', 92);
  });

  const near = createLayer(WORLD_WIDTH, H, (ctx) => paintStreet(ctx, stage));
  return { sky, far, near };
}

function paintStreet(ctx: CanvasRenderingContext2D, stage: Stage) {
  // Barandilla y pilares: marcan el fondo del ring sin tapar la ciudad.
  ctx.fillStyle = '#0a0718';
  ctx.fillRect(0, HORIZON - 42, WORLD_WIDTH, 5);
  ctx.fillRect(0, HORIZON - 20, WORLD_WIDTH, 4);
  for (let x = 10; x < WORLD_WIDTH; x += 46) ctx.fillRect(x, HORIZON - 42, 5, 44);

  stage.signs.forEach((text, i) => {
    const x = 70 + i * 330;
    ctx.fillStyle = '#0c0820';
    ctx.fillRect(x, 134, 126, HORIZON - 134);
    ctx.fillStyle = '#1a1338';
    ctx.fillRect(x + 6, 140, 114, HORIZON - 140);
    // Escaparate
    const glass = ctx.createLinearGradient(0, 236, 0, HORIZON);
    glass.addColorStop(0, stage.glow);
    glass.addColorStop(1, stage.sky[1]);
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = glass;
    ctx.fillRect(x + 16, 240, 94, 74);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0c0820';
    ctx.fillRect(x + 61, 240, 4, 74);
    for (let s = 0; s < 6; s++) {
      ctx.fillStyle = s % 2 ? '#f3ecff' : stage.sky[2];
      ctx.beginPath();
      ctx.moveTo(x + 6 + s * 19, 218);
      ctx.lineTo(x + 25 + s * 19, 218);
      ctx.lineTo(x + 28 + s * 19 - 6, 240);
      ctx.lineTo(x + 2 + s * 19, 240);
      ctx.fill();
    }
    // Rótulo de neón
    const color = i % 2 ? stage.sky[2] : stage.glow;
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 22;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x + 12, 154, 102, 46, 8);
    ctx.stroke();
    ctx.fillStyle = '#fff8ef';
    ctx.font = `700 25px ${GAME_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 63, 178, 88);
    ctx.restore();
  });

  const floor = ctx.createLinearGradient(0, HORIZON, 0, H);
  floor.addColorStop(0, '#0a0716');
  floor.addColorStop(0.35, stage.floor);
  floor.addColorStop(1, '#07050f');
  ctx.fillStyle = floor;
  ctx.fillRect(0, HORIZON, WORLD_WIDTH, H - HORIZON);
  ctx.strokeStyle = stage.glow;
  ctx.lineWidth = 1.4;
  ctx.globalAlpha = 0.28;
  ctx.beginPath();
  for (const y of [HORIZON + 12, HORIZON + 30, HORIZON + 56, HORIZON + 92]) {
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD_WIDTH, y);
  }
  for (let x = -600; x < WORLD_WIDTH + 600; x += 62) {
    const middle = WORLD_WIDTH / 2;
    ctx.moveTo(middle + (x - middle) * 0.7, HORIZON);
    ctx.lineTo(middle + (x - middle) * 1.45, H);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = stage.glow;
  ctx.fillRect(0, HORIZON - 1, WORLD_WIDTH, 2);
}

/** Decorado con tres planos que se mueven a distinta velocidad. */
export function drawStage(ctx: CanvasRenderingContext2D, stage: Stage, camera: number, time: number) {
  let layers = cache.get(stage.name);
  if (!layers) cache.set(stage.name, (layers = build(stage)));
  const travel = camera / (WORLD_WIDTH - VIEW_WIDTH);
  ctx.drawImage(layers.sky, 0, 0, W, HORIZON);
  ctx.drawImage(layers.far, -travel * 90, 0, W + 90, HORIZON);
  drawCrowd(ctx, stage, camera, time);
  ctx.drawImage(layers.near, -camera, 0, WORLD_WIDTH, H);
}

function drawCrowd(ctx: CanvasRenderingContext2D, stage: Stage, camera: number, time: number) {
  for (let i = 0; i < 26; i++) {
    const x = 20 + i * 36 + noise(i) * 14 - camera;
    if (x < -30 || x > W + 30) continue;
    const bounce = Math.abs(Math.sin(time * (2.4 + noise(i * 3)) + i)) * 7;
    const y = HORIZON - 40 - noise(i * 7) * 14 - bounce;
    ctx.fillStyle = `color-mix(in srgb, #0b0720 ${74 + noise(i * 5) * 20}%, ${stage.sky[2]})`;
    ctx.beginPath();
    ctx.arc(x, y - 13, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(x - 14, y - 4, 28, 60, 10);
    ctx.fill();
    if (i % 4 === 0) {
      ctx.save();
      ctx.translate(x + 12, y);
      ctx.rotate(0.35 + Math.sin(time * 5 + i) * 0.25);
      ctx.fillRect(-3, -28, 7, 30);
      ctx.restore();
    }
  }
}
