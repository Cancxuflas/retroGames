import { useNavigation } from '../../core/useNavigation';
import type { GameId } from '../../games/registry';
import { useArcade } from './store';

export const ARCADE_ID = 'extra-life';

/** Elegir una máquina cambia la dirección; la vista la sigue. */
export function selectGame(id: GameId) {
  if (useArcade.getState().view === 'room') useNavigation.getState().go([ARCADE_ID, id]);
}

export const leaveGame = () => useNavigation.getState().up();
