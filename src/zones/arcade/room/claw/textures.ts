import { CanvasTexture, SRGBColorSpace } from 'three';
import { GAME_FONT } from '../../../../engine/draw';

type Ctx = CanvasRenderingContext2D;

function paint(width: number, height: number, draw: (ctx: Ctx) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function rays(ctx: Ctx, x: number, y: number, radius: number, colors: readonly [string, string], count = 28) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[i % 2]!;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, radius, (i / count) * Math.PI * 2, ((i + 1.02) / count) * Math.PI * 2);
    ctx.fill();
  }
}

/** Huella de gato: la almohadilla y cuatro dedos. */
function paw(ctx: Ctx, x: number, y: number, size: number, turn: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(size, size);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -0.12);
  ctx.bezierCurveTo(0.34, -0.12, 0.62, 0.36, 0.44, 0.56);
  ctx.bezierCurveTo(0.28, 0.72, 0.16, 0.56, 0, 0.56);
  ctx.bezierCurveTo(-0.16, 0.56, -0.28, 0.72, -0.44, 0.56);
  ctx.bezierCurveTo(-0.62, 0.36, -0.34, -0.12, 0, -0.12);
  for (const [a, b, lean] of [[-0.6, -0.08, -0.4], [-0.24, -0.46, -0.12], [0.24, -0.46, 0.12], [0.6, -0.08, 0.4]] as const) {
    ctx.moveTo(a, b);
    ctx.ellipse(a, b, 0.17, 0.25, lean, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
}

const lettering = (ctx: Ctx, text: string, x: number, y: number, px: number, fill: string) => {
  ctx.font = `700 ${px}px ${GAME_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = px * 0.2;
  ctx.strokeStyle = '#3a0f4d';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
};

export const marqueeTexture = () =>
  paint(1024, 300, (ctx) => {
    rays(ctx, 512, 170, 620, ['#ff5fa8', '#f0407f']);
    paw(ctx, 112, 156, 96, -0.3, '#ffe9f3');
    paw(ctx, 912, 156, 96, 0.3, '#ffe9f3');
    lettering(ctx, 'La Zarpa', 512, 158, 150, '#fff4c9');
  });

/** Fondo de la urna. */
export const backdropTexture = () =>
  paint(512, 660, (ctx) => {
    rays(ctx, 256, 420, 640, ['#7d4fd6', '#6a3fc4'], 32);
    for (let i = 0; i < 22; i++) {
      const x = (i * 197) % 512;
      const y = (i * 131) % 660;
      paw(ctx, x, y, 17 + ((i * 7) % 12), (i * 1.7) % 6.28, i % 2 ? 'rgb(255 214 240 / 0.55)' : 'rgb(120 232 240 / 0.5)');
    }
  });

/** Cartel del frontal. */
export const posterTexture = () =>
  paint(512, 640, (ctx) => {
    rays(ctx, 256, 300, 520, ['#17a9b8', '#1fbccb']);
    paw(ctx, 256, 300, 190, 0, '#ffe9f3');
    lettering(ctx, '¡Llévate', 256, 88, 92, '#fff4c9');
    lettering(ctx, 'uno!', 256, 540, 116, '#fff4c9');
  });
