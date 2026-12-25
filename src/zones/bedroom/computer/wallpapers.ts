import { noise } from '../../../engine/layer';

interface Wallpaper {
  id: string;
  title: string;
  /** Cielo de arriba abajo, astro y tejados de lejos a cerca. */
  sky: readonly [string, string, string];
  moon: string;
  roofs: readonly [string, string, string];
}

export const WALLPAPERS: readonly Wallpaper[] = [
  { id: 'noche', title: 'Noche en los tejados', sky: ['#1b2149', '#46407f', '#c9788a'], moon: '#f6ead0', roofs: ['#4c4379', '#332d5c', '#1c1836'] },
  { id: 'atardecer', title: 'Atardecer', sky: ['#7a4a78', '#e07f63', '#f8c77c'], moon: '#fff0cf', roofs: ['#a4566a', '#713b5b', '#3d2340'] },
  { id: 'menta', title: 'Mañana de menta', sky: ['#7fb9b4', '#b7dccb', '#f7ecd0'], moon: '#ffffff', roofs: ['#74a8a0', '#4c7f7e', '#2b4f56'] },
];

/** Fondo de escritorio pintado por código; sirve para la pantalla de verdad y para la del monitor 3D. */
export function paintWallpaper(ctx: CanvasRenderingContext2D, width: number, height: number, id: string) {
  const { sky, moon, roofs } = WALLPAPERS.find((candidate) => candidate.id === id) ?? WALLPAPERS[0]!;
  // Se pinta sobre un lienzo imaginario de 900 de alto, con el centro en x = 0.
  const scale = height / 900;
  const half = width / scale / 2;
  ctx.setTransform(scale, 0, 0, scale, width / 2, 0);
  // La luna y Derek se arriman al centro en pantallas estrechas.
  const side = Math.min(330, half - 130);
  const gradient = ctx.createLinearGradient(0, 0, 0, 760);
  sky.forEach((color, i) => gradient.addColorStop(i / 2, color));
  ctx.fillStyle = gradient;
  ctx.fillRect(-half, 0, half * 2, 900);
  ctx.fillStyle = moon;
  for (const [radius, alpha] of [[230, 0.07], [170, 0.1], [115, 1]] as const) {
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(side, 330, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  roofs.forEach((color, row) => {
    ctx.fillStyle = color;
    const step = 210 + row * 50;
    const count = Math.ceil(half / step) + 1;
    for (let i = -count; i <= count; i++) {
      const seed = i + 40 + row * 31;
      const x = i * step + noise(seed) * 60;
      const top = 560 + row * 95 - noise(seed + 7) * 90;
      const w = step * 0.62;
      ctx.beginPath();
      ctx.moveTo(x - w, 900);
      ctx.lineTo(x - w, top + 70);
      ctx.lineTo(x, top);
      ctx.lineTo(x + w, top + 70);
      ctx.lineTo(x + w, 900);
      ctx.fill();
      if (noise(seed + 3) > 0.4) ctx.fillRect(x + w * 0.35, top - 26, 30, 80);
      if (row === 1 && noise(seed + 5) > 0.35) {
        ctx.fillStyle = '#ffce7d';
        ctx.globalAlpha = 0.75;
        ctx.fillRect(x - 14, top + 78, 28, 34);
        ctx.globalAlpha = 1;
        ctx.fillStyle = color;
      }
    }
  });
  // Derek, sentado en el tejado de delante.
  ctx.save();
  ctx.translate(side, 672);
  ctx.fillStyle = roofs[2];
  ctx.beginPath();
  ctx.moveTo(-190, 240);
  ctx.lineTo(-190, 62);
  ctx.lineTo(-60, 0);
  ctx.lineTo(60, 0);
  ctx.lineTo(190, 62);
  ctx.lineTo(190, 240);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -42, 32, 48, 0, 0, Math.PI * 2);
  ctx.ellipse(-3, -100, 27, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-3 + side * 25, -100);
    ctx.lineTo(-3 + side * 22, -142);
    ctx.lineTo(-3 + side * 3, -118);
    ctx.fill();
  }
  ctx.strokeStyle = roofs[2];
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(24, -8);
  ctx.bezierCurveTo(80, -4, 92, -40, 74, -70);
  ctx.stroke();
  ctx.fillStyle = '#c3e06a';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(-3 + side * 11, -102, 5.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
