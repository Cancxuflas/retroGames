import { PINBALL_GOAL, type AchievementId } from '../../achievements/list';
import type { Game } from '../../engine/types';
import { type GameId, GAMES } from '../../games/registry';

type Best = Partial<Record<GameId, number>>;

/** Logros que se merece una partida. `before` y `after` son los récords de antes y de después. */
export function rewards(id: GameId, game: Pick<Game, 'score' | 'isOver' | 'won'>, before: Best, after: Best): AchievementId[] {
  const earned: AchievementId[] = [];
  if (game.isOver) earned.push('moneda');
  if (before[id] && game.score > before[id]) earned.push('superacion');
  if (id === 'pinball' && game.score >= PINBALL_GOAL) earned.push('millon');
  if (id === 'duel' && game.won) earned.push('torneo');
  if (id === 'racer' && game.won) earned.push('carrera');
  if (GAMES.every((item) => after[item.id])) earned.push('maquinas');
  return earned;
}
