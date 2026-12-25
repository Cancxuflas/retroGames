import type { ScreenSize } from '../../engine/types';
import type { Pinball } from './pinball';
import { MISSIONS } from './rules';

/** Marcador de matriz de puntos: 128 × 32, como el de las máquinas de los noventa. */
export const DISPLAY = { columns: 128, rows: 32 } as const;
/** Vista completa en 2D: marcador arriba y mesa debajo. */
export const PINBALL_SCREEN: ScreenSize = { width: 480, height: 720 };
export const DISPLAY_SCREEN: ScreenSize = { width: 512, height: 128 };

/** Letra de 5 × 7 puntos: un byte por columna, con el bit bajo arriba. */
const FONT: Record<string, string> = {
  '0': '3E4141413E', '1': '00427F4000', '2': '4261514946', '3': '2141454B31', '4': '1814127F10',
  '5': '2745454539', '6': '3C4A494930', '7': '0171090503', '8': '3649494936', '9': '064949291E',
  A: '7E1111117E', B: '7F49494936', C: '3E41414122', D: '7F4141221C', E: '7F49494941',
  F: '7F09090901', G: '3E4149497A', H: '7F0808087F', I: '00417F4100', J: '2040413F01',
  K: '7F08142241', L: '7F40404040', M: '7F020C027F', N: '7F0408107F', O: '3E4141413E',
  P: '7F09090906', Q: '3E4151215E', R: '7F09192946', S: '4649494931', T: '01017F0101',
  U: '3F4040403F', V: '1F2040201F', W: '3F4038403F', X: '6314081463', Y: '0708700807',
  Z: '6151494543', '!': '5F', '¡': '7D', '.': '40', ':': '36', '·': '08', '-': '080808',
  '/': '2010080402', '=': '1414141414', ' ': '000000',
};
const ACCENTS: Record<string, string> = { Á: 'A', É: 'E', Í: 'I', Ó: 'O', Ú: 'U' };

type Dots = Uint8Array;

function glyph(char: string): { columns: number[]; accent: boolean } {
  const hex = FONT[ACCENTS[char] ?? char] ?? FONT['-']!;
  return { columns: (hex.match(/../g) ?? []).map((byte) => parseInt(byte, 16)), accent: char in ACCENTS };
}

const widthOf = (text: string, scale: number) =>
  [...text].reduce((sum, char) => sum + (glyph(char).columns.length + 1) * scale, -scale);

function write(dots: Dots, text: string, x: number, y: number, scale = 1, level = 3) {
  const dot = (cx: number, cy: number) => {
    for (let i = 0; i < scale; i++) {
      for (let j = 0; j < scale; j++) {
        const px = x + cx * scale + i;
        const py = y + cy * scale + j;
        if (px >= 0 && px < DISPLAY.columns && py >= 0 && py < DISPLAY.rows) {
          dots[py * DISPLAY.columns + px] = level;
        }
      }
    }
  };
  for (const char of text) {
    const { columns, accent } = glyph(char);
    columns.forEach((bits, cx) => {
      for (let cy = 0; cy < 7; cy++) if (bits & (1 << cy)) dot(cx, cy);
    });
    if (accent) dot(2, -1);
    x += (columns.length + 1) * scale;
  }
}

const center = (dots: Dots, text: string, y: number, scale = 1, level = 3) =>
  write(dots, text, Math.round((DISPLAY.columns - widthOf(text, scale)) / 2), y, scale, level);
const right = (dots: Dots, text: string, y: number, level = 3) =>
  write(dots, text, DISPLAY.columns - widthOf(text, 1) - 1, y, 1, level);

const number = (value: number) =>
  String(Math.floor(value)).replace(/\B(?=(\d{3})+$)/g, '.');

/** Qué muestra el marcador en cada momento, con cuatro niveles de brillo. */
export function composeDisplay(game: Pinball): Dots {
  const dots = new Uint8Array(DISPLAY.columns * DISPLAY.rows);
  const { rules } = game;
  const blink = game.time % 0.5 < 0.32;

  if (game.phase === 'bonus') {
    if (game.tilted) {
      center(dots, 'SIN BONUS', 9, 2);
      return dots;
    }
    const count = Math.min(1, game.clock / 1.5);
    center(dots, `BONUS X${rules.bonusMultiplier}`, 3, 1, 2);
    center(dots, number(game.lastBonus * count), 14, 2);
    return dots;
  }
  if (game.phase === 'over') {
    center(dots, 'FIN DE PARTIDA', 3, 1, 2);
    center(dots, number(game.score), 14, 2);
    return dots;
  }
  if (rules.message) {
    const title = rules.message.title.toUpperCase();
    const detail = rules.message.detail?.toUpperCase();
    const scale = widthOf(title, 2) <= DISPLAY.columns - 4 ? 2 : 1;
    const top = detail ? (scale === 2 ? 4 : 7) : scale === 2 ? 9 : 12;
    center(dots, title, top, scale);
    if (detail && blink) center(dots, detail, 23, 1, 3);
    // Destellos a los lados
    const step = Math.floor(game.time * 12) % 4;
    for (let y = step; y < DISPLAY.rows; y += 4) {
      dots[y * DISPLAY.columns] = 2;
      dots[(DISPLAY.rows - y) * DISPLAY.columns - 1] = 2;
    }
    return dots;
  }

  center(dots, number(game.score), 4, 2);
  if (game.physics.waiting && !rules.multiball) {
    if (blink) center(dots, 'TIRA Y SUELTA', 23, 1, 2);
  } else if (rules.multiball) {
    center(dots, rules.superJackpot ? 'SÚPER AL AGUJERO' : 'MULTIBOLA: RAMPAS', 23, 1, blink ? 3 : 1);
  } else if (rules.mission !== null) {
    const mission = MISSIONS[rules.mission]!;
    write(dots, `${mission.name.toUpperCase()} ${rules.missionHits}/${mission.goal}`, 1, 23, 1, 2);
    right(dots, String(Math.ceil(rules.missionTime)), 23, rules.missionTime < 8 && !blink ? 1 : 3);
  } else {
    write(dots, `BOLA ${game.ball}`, 1, 23, 1, 2);
    if (rules.fieldMultiplier > 1) {
      right(dots, `TODO X${rules.fieldMultiplier} ${Math.ceil(rules.fieldTime)}`, 23);
    } else right(dots, `BONUS X${rules.bonusMultiplier}`, 23, 2);
  }
  return dots;
}

const SHADES = ['#2a1206', '#7a3208', '#d9660f', '#ffa53a'];

export function drawDisplay(ctx: CanvasRenderingContext2D, game: Pinball) {
  const size = DISPLAY_SCREEN.width / DISPLAY.columns;
  ctx.fillStyle = '#0b0402';
  ctx.fillRect(0, 0, DISPLAY_SCREEN.width, DISPLAY_SCREEN.height);
  const dots = composeDisplay(game);
  SHADES.forEach((shade, level) => {
    ctx.fillStyle = shade;
    ctx.beginPath();
    for (let i = 0; i < dots.length; i++) {
      if (dots[i] !== level) continue;
      const x = ((i % DISPLAY.columns) + 0.5) * size;
      const y = (Math.floor(i / DISPLAY.columns) + 0.5) * size;
      ctx.moveTo(x + size * 0.42, y);
      ctx.arc(x, y, size * 0.42, 0, Math.PI * 2);
    }
    ctx.fill();
  });
}
