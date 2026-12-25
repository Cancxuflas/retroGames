import { GAME_FONT } from '../../../../engine/draw';

type Ctx = CanvasRenderingContext2D;

function paint(width: number, height: number, draw: (ctx: Ctx) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!);
  return canvas;
}

export const bumperCapTexture = (color: string) =>
  paint(256, 256, (ctx) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 256, 256);
    ctx.translate(128, 128);
    const ringAt = (r: number, fill: string) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    };
    ringAt(112, '#1b0b3a');
    ringAt(100, color);
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 ? 42 : 94;
      const a = (i / 16) * Math.PI * 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.fill();
    ringAt(34, '#1b0b3a');
    ringAt(24, '#ffd23f');
  });

export const rampTexture = () =>
  paint(128, 512, (ctx) => {
    ctx.fillStyle = '#0fae8a';
    ctx.fillRect(0, 0, 128, 512);
    ctx.lineWidth = 16;
    ctx.strokeStyle = '#d6ffe9';
    for (let y = -20; y < 540; y += 70) {
      ctx.beginPath();
      ctx.moveTo(34, y + 34);
      ctx.lineTo(64, y);
      ctx.lineTo(94, y + 34);
      ctx.stroke();
    }
  });

export const shadowTexture = () =>
  paint(64, 64, (ctx) => {
    const blur = ctx.createRadialGradient(32, 32, 4, 32, 32, 32);
    blur.addColorStop(0, 'rgb(0 0 0 / 0.85)');
    blur.addColorStop(0.45, 'rgb(0 0 0 / 0.5)');
    blur.addColorStop(1, 'rgb(0 0 0 / 0)');
    ctx.fillStyle = blur;
    ctx.fillRect(0, 0, 64, 64);
  });

const CARDS = [
  ['Cómo se juega', 'N-O-V-A sube el bonus', 'Dianas moradas: todo x2', 'Dianas verdes: bloqueo'],
  ['Premios', 'Multibola: 2 bloqueos', 'Jackpot: las dos rampas', 'Bola extra: 750.000'],
] as const;

/** Tarjetas de instrucciones junto al desagüe, como en las máquinas de verdad. */
export const cardTexture = (index: number) =>
  paint(512, 243, (ctx) => {
    ctx.fillStyle = '#fff3d6';
    ctx.fillRect(0, 0, 512, 243);
    ctx.strokeStyle = '#d62a78';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 223);
    ctx.fillStyle = '#2a0f4d';
    ctx.textAlign = 'center';
    CARDS[index]!.forEach((line, i) => {
      ctx.font = `${i ? 600 : 700} ${i ? 34 : 42}px ${GAME_FONT}`;
      ctx.fillText(line, 256, 64 + i * 48);
    });
  });

/** Dos franjas de luz en diagonal: el reflejo del techo en el cristal. */
export const glassTexture = () =>
  paint(256, 512, (ctx) => {
    ctx.rotate(-0.35);
    for (const [y, height, alpha] of [[130, 60, 0.8], [215, 22, 0.5], [420, 90, 0.4]] as const) {
      const shine = ctx.createLinearGradient(0, y, 0, y + height);
      shine.addColorStop(0, 'rgb(190 210 255 / 0)');
      shine.addColorStop(0.5, `rgb(210 225 255 / ${alpha})`);
      shine.addColorStop(1, 'rgb(190 210 255 / 0)');
      ctx.fillStyle = shine;
      ctx.fillRect(-300, y, 900, height);
    }
  });

/** Frontal del cabezal. El hueco de abajo es para el marcador. */
export const novaBackglass = () =>
  paint(1024, 900, (ctx) => {
    const w = 1024;
    const sky = ctx.createRadialGradient(w / 2, 330, 20, w / 2, 330, 700);
    sky.addColorStop(0, '#ffd98a');
    sky.addColorStop(0.16, '#ff7a2b');
    sky.addColorStop(0.42, '#c21f7a');
    sky.addColorStop(0.75, '#3a1186');
    sky.addColorStop(1, '#0b0524');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, 900);
    ctx.save();
    ctx.translate(w / 2, 330);
    for (let i = 0; i < 36; i++) {
      ctx.rotate(Math.PI / 18);
      ctx.fillStyle = i % 2 ? 'rgb(255 230 150 / 0.26)' : 'rgb(255 80 160 / 0.2)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-26, -640);
      ctx.lineTo(26, -640);
      ctx.fill();
    }
    ctx.restore();
    const planet = (x: number, y: number, r: number, light: string, dark: string) => {
      const ball = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
      ball.addColorStop(0, light);
      ball.addColorStop(1, dark);
      ctx.fillStyle = ball;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    planet(150, 560, 150, '#5fe3ff', '#14206e');
    planet(900, 130, 92, '#ff9ad0', '#5a1470');
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.ellipse(900, 130, 158, 34, -0.35, 0.25, Math.PI - 0.25);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '400 236px Monoton, sans-serif';
    ctx.lineWidth = 34;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1b0638';
    ctx.strokeText('NOVA', w / 2, 330);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('NOVA', w / 2, 330);
    ctx.fillStyle = '#07031a';
    ctx.fillRect(0, 640, w, 260);
  });
