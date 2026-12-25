import type { ScreenSize } from '../../engine/types';
import { center, DISPLAY, type Dots, drawDots, number, right, widthOf, write } from '../dotMatrix';
import type { Pinball } from './pinball';
import { MISSIONS } from './rules';

/** Vista completa en 2D: marcador arriba y mesa debajo. */
export const PINBALL_SCREEN: ScreenSize = { width: 480, height: 720 };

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

export const drawDisplay = (ctx: CanvasRenderingContext2D, game: Pinball) => drawDots(ctx, composeDisplay(game));
