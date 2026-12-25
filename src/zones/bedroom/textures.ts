import { CanvasTexture, SRGBColorSpace } from 'three';
import { noise } from '../../engine/layer';

/** Ciudad de noche al otro lado de la ventana. */
export function nightTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;
  const sky = ctx.createLinearGradient(0, 0, 0, 640);
  sky.addColorStop(0, '#101a45');
  sky.addColorStop(0.55, '#33407f');
  sky.addColorStop(0.85, '#7a5c92');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 640);
  for (let i = 0; i < 110; i++) {
    ctx.fillStyle = `rgb(255 255 255 / ${0.25 + noise(i + 3) * 0.7})`;
    const size = noise(i + 9) > 0.85 ? 3 : 1.6;
    ctx.fillRect(noise(i) * 1024, noise(i + 50) * 380, size, size);
  }
  const halo = ctx.createRadialGradient(640, 190, 20, 640, 190, 130);
  halo.addColorStop(0, 'rgb(220 230 255 / 0.5)');
  halo.addColorStop(1, 'rgb(220 230 255 / 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(500, 50, 280, 280);
  ctx.fillStyle = '#f4f1e4';
  ctx.beginPath();
  ctx.arc(640, 190, 34, 0, Math.PI * 2);
  ctx.fill();
  // Dos filas de edificios; la cercana, más oscura y con ventanas encendidas.
  for (const [base, tone, seed] of [[430, '#2b3264', 20], [490, '#161b3e', 70]] as const) {
    for (let i = 0; i < 16; i++) {
      const top = base - noise(i + seed) * 130;
      ctx.fillStyle = tone;
      ctx.fillRect(i * 66 - 10, top, 62, 640);
      if (seed !== 70) continue;
      for (let j = 0; j < 24; j++) {
        if (noise(i * 31 + j) < 0.55) continue;
        ctx.fillStyle = noise(i + j * 7) > 0.3 ? '#ffcf87' : '#9fc4ff';
        ctx.fillRect(i * 66 + (j % 4) * 13, top + 14 + Math.floor(j / 4) * 19, 6, 9);
      }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
