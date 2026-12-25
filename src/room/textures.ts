import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

/** Todas las texturas se pintan por código: el proyecto no usa imágenes ajenas. */
function paint(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void,
) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!, width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function marqueeTexture(title: string, color: string, accent: string) {
  return paint(768, 256, (ctx, w, h) => {
    const background = ctx.createLinearGradient(0, 0, w, h);
    background.addColorStop(0, '#12062e');
    background.addColorStop(0.5, color);
    background.addColorStop(1, '#12062e');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 7;
    for (let x = -h; x < w; x += 46) {
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + h, 0);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(10,3,32,.72)';
    ctx.fillRect(0, 44, w, h - 88);
    let size = 128;
    do {
      size -= 4;
      ctx.font = `400 ${size}px Monoton, "Chakra Petch", sans-serif`;
    } while (ctx.measureText(title).width > w - 60);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = color;
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#fff6e8';
    ctx.fillText(title, w / 2, h / 2 + 4);
  });
}

/** Vinilo lateral: franjas en diagonal con un sol retro. Se proyecta sobre el perfil del mueble. */
export function sideArtTexture(color: string, accent: string) {
  return paint(512, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#0a0518';
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w * 0.5, h * 0.42);
    const sun = ctx.createLinearGradient(0, -190, 0, 190);
    sun.addColorStop(0, accent);
    sun.addColorStop(1, color);
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(0, 0, 175, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0a0518';
    for (let i = 0; i < 6; i++) ctx.fillRect(-190, 10 + i * 30, 380, 5 + i * 3);
    ctx.restore();
    [color, accent, color].forEach((stripe, i) => {
      ctx.strokeStyle = stripe;
      ctx.lineWidth = 26 - i * 7;
      ctx.beginPath();
      ctx.moveTo(-40, h * 0.72 + i * 62);
      ctx.lineTo(w * 0.55, h * 0.72 + i * 62);
      ctx.lineTo(w + 60, h * 0.5 + i * 62);
      ctx.stroke();
    });
  });
}

export function comingSoonTexture() {
  return paint(240, 320, (ctx, w, h) => {
    ctx.fillStyle = '#080614';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#6a5cff';
    ctx.textAlign = 'center';
    ctx.font = '700 30px "Chakra Petch", sans-serif';
    ctx.fillText('Muy pronto', w / 2, h / 2);
    ctx.font = '600 16px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#4a3fa8';
    ctx.fillText('Juego en camino', w / 2, h / 2 + 30);
  });
}

export function wallTexture() {
  const texture = paint(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#4a3d78';
    ctx.fillRect(0, 0, w, h);
    const rows = 12;
    const brickH = h / rows;
    const brickW = w / 6;
    for (let r = 0; r < rows; r++) {
      for (let c = -1; c < 7; c++) {
        const shade = 34 + ((r * 7 + ((c + 6) % 6) * 13) % 9);
        ctx.fillStyle = `hsl(252 34% ${shade}%)`;
        ctx.fillRect(c * brickW + (r % 2) * (brickW / 2) + 2, r * brickH + 2, brickW - 4, brickH - 4);
      }
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

export function floorTexture() {
  const texture = paint(512, 512, (ctx, w) => {
    const half = w / 2;
    for (const [x, y, fill] of [
      [0, 0, '#241a45'],
      [half, 0, '#171030'],
      [0, half, '#171030'],
      [half, half, '#241a45'],
    ] as const) {
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, half, half);
      ctx.strokeStyle = '#0a0618';
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, half, half);
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

export function playfieldTexture(color: string, accent: string) {
  return paint(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#150a38';
    ctx.fillRect(0, 0, w, h);
    ctx.lineWidth = 7;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(24, h - 90);
    ctx.lineTo(24, 110);
    ctx.quadraticCurveTo(w / 2, -40, w - 24, 110);
    ctx.lineTo(w - 24, h - 90);
    ctx.stroke();
    for (const [x, y, r, fill] of [
      [84, 150, 27, color],
      [172, 150, 27, accent],
      [128, 220, 27, '#ffffff'],
      [70, 300, 12, accent],
      [186, 300, 12, color],
    ] as const) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#150a38';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(66, h - 92);
    ctx.lineTo(112, h - 62);
    ctx.moveTo(w - 66, h - 92);
    ctx.lineTo(w - 112, h - 62);
    ctx.stroke();
  });
}

export function backglassTexture(color: string, accent: string) {
  return paint(512, 384, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#1a0a4a');
    sky.addColorStop(1, color);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w / 2, h / 2);
    ctx.fillStyle = accent;
    ctx.beginPath();
    for (let i = 0; i < 20; i++) {
      const r = i % 2 ? 80 : 165;
      const a = (i / 20) * Math.PI * 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.fill();
    ctx.fillStyle = '#12062e';
    ctx.fillRect(-w / 2, -44, w, 88);
    ctx.fillStyle = '#fff6e8';
    ctx.font = '400 78px Monoton, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Pinball', 0, 4);
  });
}
