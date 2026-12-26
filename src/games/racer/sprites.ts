import { GAME_FONT } from '../../engine/draw';
import { createLayer, noise, type Paint } from '../../engine/layer';
import type { CarKind } from './racer';
import { type PropKind, ZONES } from './track';

export interface Sprite {
  image: HTMLCanvasElement;
  /** Tamaño en el mundo, en las mismas unidades que la carretera. */
  width: number;
  height: number;
}

const cache = new Map<string, Sprite>();
function sprite(key: string, w: number, h: number, scale: number, paint: Paint): Sprite {
  let made = cache.get(key);
  if (!made) {
    made = { image: createLayer(w, h, paint), width: w * scale, height: h * scale };
    cache.set(key, made);
  }
  return made;
}

const glow = (ctx: CanvasRenderingContext2D, color: string, blur: number) => {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
};

const NEON = ['#ff4df0', '#22e6ff', '#ffd84d'] as const;
const ADS = ['Ruta 86', 'Neón FM', 'Extra Life'] as const;

export function propSprite(kind: PropKind, variant: number): Sprite {
  const key = `${kind}${variant}`;
  switch (kind) {
    case 'palm':
      return sprite(key, 150, 230, 9, (ctx) => {
        ctx.lineCap = 'round';
        const lean = (variant - 1) * 14;
        for (let i = 0; i < 12; i++) {
          const t = i / 12;
          ctx.strokeStyle = i % 2 ? '#5a2d2a' : '#74402f';
          ctx.lineWidth = 13 - t * 5;
          ctx.beginPath();
          ctx.moveTo(75 + lean * t * t, 228 - t * 165);
          ctx.lineTo(75 + lean * (t + 0.09) ** 2, 228 - (t + 0.08) * 165);
          ctx.stroke();
        }
        const top = { x: 75 + lean, y: 62 };
        for (let i = 0; i < 9; i++) {
          const a = -Math.PI * (0.04 + (i / 8) * 0.92);
          const reach = 66 - Math.abs(i - 4) * 1.5;
          const tip = { x: top.x + Math.cos(a) * reach, y: top.y + Math.sin(a) * 40 + 26 };
          ctx.fillStyle = i % 2 ? '#1f7a52' : '#2c9a62';
          ctx.beginPath();
          ctx.moveTo(top.x, top.y);
          ctx.quadraticCurveTo(top.x + Math.cos(a) * 42, top.y + Math.sin(a) * 58, tip.x, tip.y);
          ctx.quadraticCurveTo(top.x + Math.cos(a) * 30, top.y + Math.sin(a) * 26, top.x, top.y + 9);
          ctx.fill();
        }
        ctx.fillStyle = '#ffb05e';
        for (const dx of [-7, 4]) {
          ctx.beginPath();
          ctx.arc(top.x + dx, top.y + 8, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    case 'bush':
      return sprite(key, 110, 60, 7, (ctx) => {
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = i % 2 ? '#2f7a4a' : '#24623f';
          ctx.beginPath();
          ctx.arc(20 + i * 14, 42 - noise(i + variant) * 16, 17, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.clearRect(0, 58, 110, 2);
      });
    case 'umbrella':
      return sprite(key, 130, 120, 6.5, (ctx) => {
        ctx.fillStyle = '#fff3e0';
        ctx.fillRect(62, 30, 5, 88);
        const color = ['#ff4d6d', '#22b8d6', '#ffb02e'][variant]!;
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = i % 2 ? '#fff3e0' : color;
          ctx.beginPath();
          ctx.moveTo(65, 8);
          ctx.quadraticCurveTo(14 + i * 18, 18, 6 + i * 20, 52);
          ctx.lineTo(26 + i * 20, 52);
          ctx.quadraticCurveTo(28 + i * 16, 18, 65, 8);
          ctx.fill();
        }
        ctx.fillStyle = color;
        ctx.fillRect(18, 106, 40, 10);
      });
    case 'lamp':
      return sprite(key, 90, 250, 8.5, (ctx) => {
        ctx.strokeStyle = '#4a4470';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(45, 250);
        ctx.lineTo(45, 30);
        ctx.moveTo(14, 26);
        ctx.quadraticCurveTo(45, 8, 76, 26);
        ctx.stroke();
        glow(ctx, '#ffe9b0', 20);
        ctx.fillRect(4, 24, 24, 8);
        ctx.fillRect(62, 24, 24, 8);
      });
    case 'tower':
      return sprite(key, 200, 420, 13, (ctx) => {
        const top = [20, 90, 50][variant]!;
        const wall = ctx.createLinearGradient(0, 0, 200, 0);
        wall.addColorStop(0, '#221a52');
        wall.addColorStop(1, '#0e0a28');
        ctx.fillStyle = wall;
        ctx.fillRect(10, top, 180, 420 - top);
        for (let y = top + 18; y < 400; y += 20) {
          for (let x = 24; x < 176; x += 20) {
            const lit = noise(x * 1.3 + y * 2.1 + variant);
            ctx.fillStyle = lit > 0.55 ? (lit > 0.85 ? '#7df4ff' : '#ffd98a') : '#17113a';
            ctx.fillRect(x, y, 12, 11);
          }
        }
        glow(ctx, NEON[variant]!, 18);
        ctx.fillRect(10, top, 180, 5);
        ctx.fillRect(10, top, 4, 420 - top);
        ctx.fillRect(186, top, 4, 420 - top);
      });
    case 'billboard':
      return sprite(key, 220, 190, 8.5, (ctx) => {
        ctx.fillStyle = '#2a2348';
        ctx.fillRect(40, 100, 10, 90);
        ctx.fillRect(170, 100, 10, 90);
        ctx.fillStyle = '#0d0826';
        ctx.fillRect(6, 10, 208, 98);
        glow(ctx, NEON[variant]!, 18);
        ctx.lineWidth = 5;
        ctx.strokeRect(10, 14, 200, 90);
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 38px ${GAME_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ADS[variant]!, 110, 61, 180);
      });
    case 'cactus':
      return sprite(key, 110, 170, 7.5, (ctx) => {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const draw = (color: string, width: number, dx: number) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(55 + dx, 168);
          ctx.lineTo(55 + dx, 22);
          ctx.moveTo(55 + dx, 112);
          ctx.lineTo(20 + dx, 104);
          ctx.lineTo(20 + dx, 62);
          if (variant !== 1) {
            ctx.moveTo(55 + dx, 92);
            ctx.lineTo(90 + dx, 86);
            ctx.lineTo(90 + dx, 44);
          }
          ctx.stroke();
        };
        draw('#1f5a3c', 24, 0);
        draw('#34875a', 13, -3);
      });
    case 'rock':
      return sprite(key, 190, 110, 8, (ctx) => {
        const shades = variant === 2 ? ['#8fa3b8', '#6d8198'] : ['#a8492a', '#7d3020'];
        ctx.fillStyle = shades[1]!;
        ctx.beginPath();
        for (const [x, y] of [[4, 110], [20, 52], [58, 16], [104, 26], [150, 8], [180, 60], [188, 110]]) {
          ctx.lineTo(x!, y!);
        }
        ctx.fill();
        ctx.fillStyle = shades[0]!;
        ctx.beginPath();
        for (const [x, y] of [[4, 110], [20, 52], [58, 16], [104, 26], [74, 62], [84, 110]]) {
          ctx.lineTo(x!, y!);
        }
        ctx.fill();
      });
    case 'pine':
      return sprite(key, 130, 230, 8.5, (ctx) => {
        ctx.fillStyle = '#4a2f2a';
        ctx.fillRect(57, 190, 16, 40);
        for (let i = 0; i < 4; i++) {
          const y = 52 + i * 44;
          const half = 24 + i * 12;
          ctx.fillStyle = '#17564f';
          ctx.beginPath();
          ctx.moveTo(65, y - 48);
          ctx.lineTo(65 + half, y + 22);
          ctx.lineTo(65 - half, y + 22);
          ctx.fill();
          ctx.fillStyle = '#e8f6ff';
          ctx.beginPath();
          ctx.moveTo(65, y - 48);
          ctx.lineTo(65 + half * 0.5, y - 13);
          ctx.lineTo(65 + half * 0.1, y - 18);
          ctx.lineTo(65 - half * 0.25, y - 6);
          ctx.lineTo(65 - half * 0.6, y - 6);
          ctx.fill();
        }
      });
    case 'pylon':
      return sprite(key, 60, 260, 9, (ctx) => {
        ctx.fillStyle = '#1a1250';
        ctx.fillRect(18, 10, 24, 250);
        glow(ctx, NEON[variant % 2]!, 18);
        ctx.fillRect(26, 16, 8, 240);
        ctx.fillRect(10, 10, 40, 7);
      });
    case 'ring':
      return sprite(key, 520, 300, 11, (ctx) => {
        glow(ctx, NEON[variant % 2]!, 26);
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(26, 300);
        ctx.lineTo(26, 150);
        ctx.quadraticCurveTo(30, 26, 260, 26);
        ctx.quadraticCurveTo(490, 26, 494, 150);
        ctx.lineTo(494, 300);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.stroke();
      });
    case 'arrow':
      return sprite(key, 90, 90, 5.5, (ctx) => {
        ctx.fillStyle = '#3a3360';
        ctx.fillRect(20, 50, 6, 40);
        ctx.fillRect(64, 50, 6, 40);
        ctx.fillStyle = '#1a0d2a';
        ctx.fillRect(2, 4, 86, 52);
        ctx.translate(45, 30);
        ctx.scale(variant, 1);
        glow(ctx, '#ffd23f', 10);
        ctx.lineWidth = 9;
        for (const x of [-22, 6]) {
          ctx.beginPath();
          ctx.moveTo(x, -16);
          ctx.lineTo(x + 16, 0);
          ctx.lineTo(x, 16);
          ctx.stroke();
        }
      });
    case 'gantry':
      return sprite(key, 560, 270, 9.4, (ctx) => {
        const last = variant >= ZONES.length;
        ctx.fillStyle = '#2a2050';
        ctx.fillRect(14, 40, 20, 230);
        ctx.fillRect(526, 40, 20, 230);
        ctx.fillStyle = '#0d0826';
        ctx.fillRect(8, 16, 544, 86);
        if (last) {
          for (let i = 0; i < 34; i++) {
            ctx.fillStyle = i % 2 ? '#ffffff' : '#0d0826';
            ctx.fillRect(8 + i * 16, 16, 16, 12);
            ctx.fillStyle = i % 2 ? '#0d0826' : '#ffffff';
            ctx.fillRect(8 + i * 16, 90, 16, 12);
          }
        }
        glow(ctx, last ? '#ffd84d' : '#5dff9b', 20);
        ctx.lineWidth = 5;
        ctx.strokeRect(10, 18, 540, 82);
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 46px ${GAME_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(last ? 'Meta' : ZONES[variant]!.name, 280, 61, 500);
      });
  }
}

const BODY = {
  rival: ['#ff3b30', '#ffd23f', '#22e6ff', '#c06bff', '#5dff9b', '#ff8a1f', '#ff4df0'],
  other: ['#d9dfef', '#7a8fc4', '#c4574a', '#4f9a8a', '#e0b04a'],
} as const;

export function carSprite(kind: CarKind, color: number): Sprite {
  const key = `${kind}${color}`;
  if (kind === 'rival') {
    return sprite(key, 170, 92, 3.6, (ctx) => {
      ctx.translate(85, 90);
      paintSportsCar(ctx, { color: BODY.rival[color]!, braking: false, turn: 0 });
    });
  }
  const paint = BODY.other[color]!;
  if (kind === 'sedan') {
    return sprite(key, 140, 100, 4, (ctx) => {
      wheels(ctx, 16, 124, 80, 18);
      ctx.fillStyle = paint;
      ctx.beginPath();
      ctx.moveTo(26, 46);
      ctx.lineTo(40, 10);
      ctx.quadraticCurveTo(70, 4, 100, 10);
      ctx.lineTo(114, 46);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(10, 42, 120, 44, 10);
      ctx.fill();
      ctx.fillStyle = '#141a33';
      ctx.beginPath();
      ctx.moveTo(36, 42);
      ctx.lineTo(46, 16);
      ctx.lineTo(94, 16);
      ctx.lineTo(104, 42);
      ctx.fill();
      ctx.fillStyle = 'rgb(0 0 0 / .3)';
      ctx.fillRect(10, 72, 120, 14);
      ctx.fillStyle = '#f2f2f2';
      ctx.fillRect(54, 60, 32, 12);
      lights(ctx, [16, 104], 52, 20, 10);
    });
  }
  if (kind === 'van') {
    return sprite(key, 150, 140, 4.4, (ctx) => {
      wheels(ctx, 16, 134, 120, 18);
      ctx.fillStyle = paint;
      ctx.beginPath();
      ctx.roundRect(12, 6, 126, 122, 12);
      ctx.fill();
      ctx.fillStyle = '#141a33';
      ctx.fillRect(24, 20, 48, 38);
      ctx.fillRect(78, 20, 48, 38);
      ctx.fillStyle = 'rgb(0 0 0 / .35)';
      ctx.fillRect(73, 14, 4, 108);
      ctx.fillRect(12, 112, 126, 16);
      lights(ctx, [18, 118], 72, 14, 24);
    });
  }
  return sprite(key, 180, 210, 5, (ctx) => {
    wheels(ctx, 18, 162, 186, 24);
    ctx.fillStyle = '#e8e4f2';
    ctx.fillRect(8, 6, 164, 168);
    ctx.fillStyle = paint;
    ctx.fillRect(8, 60, 164, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 30px ${GAME_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('Fletes', 90, 93);
    ctx.fillStyle = 'rgb(0 0 0 / .3)';
    ctx.fillRect(88, 6, 4, 168);
    ctx.fillStyle = '#2a2440';
    ctx.fillRect(8, 172, 164, 18);
    lights(ctx, [14, 142], 174, 24, 11);
  });
}

function wheels(ctx: CanvasRenderingContext2D, left: number, right: number, y: number, width: number) {
  ctx.fillStyle = '#0a0812';
  for (const x of [left, right]) ctx.fillRect(x - width / 2 + 4, y - 12, width, 32);
}

function lights(ctx: CanvasRenderingContext2D, xs: readonly number[], y: number, w: number, h: number) {
  ctx.save();
  glow(ctx, '#ff3b30', 12);
  for (const x of xs) ctx.fillRect(x, y, w, h);
  ctx.restore();
}

/**
 * Deportivo en cuña visto por detrás, con las ruedas apoyadas en y = 0.
 * `turn` (de -1 a 1) desplaza el techo para que parezca girar.
 */
export function paintSportsCar(
  ctx: CanvasRenderingContext2D,
  { color, braking, turn }: { color: string; braking: boolean; turn: number },
) {
  const shift = turn * 13;
  ctx.fillStyle = '#07060e';
  for (const side of [-1, 1]) {
    const lead = side * turn * 5;
    ctx.beginPath();
    ctx.roundRect(side * 63 - 15 + lead, -31, 30, 31, 5);
    ctx.fill();
  }
  // Techo y luneta
  const roof = ctx.createLinearGradient(0, -80, 0, -44);
  roof.addColorStop(0, '#ffffff');
  roof.addColorStop(0.25, color);
  roof.addColorStop(1, color);
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(-56, -44);
  ctx.quadraticCurveTo(-44 + shift, -76, -34 + shift, -77);
  ctx.lineTo(34 + shift, -77);
  ctx.quadraticCurveTo(44 + shift, -76, 56, -44);
  ctx.fill();
  ctx.fillStyle = '#0c0a1c';
  ctx.beginPath();
  ctx.moveTo(-45, -46);
  ctx.lineTo(-31 + shift, -72);
  ctx.lineTo(31 + shift, -72);
  ctx.lineTo(45, -46);
  ctx.fill();
  ctx.strokeStyle = 'rgb(255 255 255 / .2)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 5; i++) {
    const t = i / 5;
    ctx.beginPath();
    ctx.moveTo((-45 + 14 * t) + shift * t, -46 - 26 * t);
    ctx.lineTo((45 - 14 * t) + shift * t, -46 - 26 * t);
    ctx.stroke();
  }
  // Carrocería ancha
  const body = ctx.createLinearGradient(0, -52, 0, -8);
  body.addColorStop(0, '#ffffff');
  body.addColorStop(0.16, color);
  body.addColorStop(0.75, color);
  body.addColorStop(1, '#1a0d1c');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-76, -40);
  ctx.quadraticCurveTo(-72, -52, -56, -52);
  ctx.lineTo(56, -52);
  ctx.quadraticCurveTo(72, -52, 76, -40);
  ctx.lineTo(78, -16);
  ctx.lineTo(70, -8);
  ctx.lineTo(-70, -8);
  ctx.lineTo(-78, -16);
  ctx.fill();
  // Alerón
  ctx.fillStyle = '#100c22';
  ctx.fillRect(-60, -62, 6, 12);
  ctx.fillRect(54, -62, 6, 12);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-78, -67, 156, 8, 3);
  ctx.fill();
  // Tira de luces
  ctx.fillStyle = '#12091a';
  ctx.beginPath();
  ctx.roundRect(-70, -40, 140, 15, 4);
  ctx.fill();
  ctx.save();
  glow(ctx, braking ? '#ff2418' : '#ff5a4d', braking ? 24 : 9);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) ctx.fillRect(side * (30 + i * 14) - 6, -37, 11, 9);
  }
  ctx.restore();
  ctx.fillStyle = '#f4f0ff';
  ctx.fillRect(-15, -38, 30, 11);
  ctx.fillStyle = '#0d0818';
  ctx.fillRect(-48, -17, 96, 9);
  ctx.fillStyle = '#a8a4c0';
  for (const x of [-34, -22, 22, 34]) {
    ctx.beginPath();
    ctx.arc(x, -11, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}
