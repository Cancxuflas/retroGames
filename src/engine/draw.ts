import { WIDTH } from './types';

export const GAME_FONT = '"Chakra Petch", system-ui, sans-serif';

export interface Hud {
  score: number;
  level: number;
  lives?: number;
  color: string;
}

export const HUD_HEIGHT = 48;

export function drawHud(ctx: CanvasRenderingContext2D, { score, level, lives, color }: Hud) {
  ctx.save();
  ctx.font = `700 22px ${GAME_FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText(score.toLocaleString('es-ES'), 14, HUD_HEIGHT / 2);
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.fillText(`Nivel ${level}`, WIDTH / 2, HUD_HEIGHT / 2);
  if (lives !== undefined) {
    for (let i = 0; i < Math.min(lives, 6); i++) {
      ctx.beginPath();
      ctx.arc(WIDTH - 20 - i * 20, HUD_HEIGHT / 2, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillRect(0, HUD_HEIGHT - 2, WIDTH, 2);
  ctx.restore();
}

/** Ejecuta un dibujo con halo de neón del color indicado. */
export function withGlow(
  ctx: CanvasRenderingContext2D,
  color: string,
  blur: number,
  paint: () => void,
) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  paint();
  ctx.restore();
}

export function fillRound(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}
