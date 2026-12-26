import { create } from 'zustand';
import { readSaved, writeSaved } from '../../core/storage';
import type { GameId } from '../../games/registry';

/** No se puede cambiar: aquí están los récords de quien ya ha jugado. */
export const RECORDS_KEY = 'extra-life';

type Records = Partial<Record<GameId, number>>;

/** Lee los récords de cualquier versión: la primera no llevaba número. */
export function loadRecords(): Records {
  const { best } = readSaved(RECORDS_KEY);
  if (typeof best !== 'object' || best === null) return {};
  return Object.fromEntries(Object.entries(best).filter(([, score]) => Number.isFinite(score)));
}

const saveRecords = (best: Records) => writeSaved(RECORDS_KEY, { version: 2, best });

/** `room`: mirando la sala · `approach`: la cámara va hacia la máquina · `play`: jugando. */
type View = 'room' | 'approach' | 'play';

interface ArcadeState {
  best: Records;
  view: View;
  gameId: GameId | null;
  /** Máquina señalada con el ratón o con el foco del teclado. */
  highlighted: string | null;
  notice: string | null;
  /** Lleva la vista al juego de la dirección actual, o a la sala si no hay ninguno. */
  show: (id: GameId | null) => void;
  arrive: () => void;
  highlight: (machine: string | null) => void;
  notify: (message: string | null) => void;
  /** Guarda la puntuación y dice si es un récord. */
  record: (id: GameId, score: number) => boolean;
}

export const useArcade = create<ArcadeState>()((set, get) => ({
  best: loadRecords(),
  view: 'room',
  gameId: null,
  highlighted: null,
  notice: null,
  show: (id) => {
    if (id === get().gameId) return;
    if (id) set({ view: 'approach', gameId: id, highlighted: null, notice: null });
    else set({ view: 'room', gameId: null });
  },
  arrive: () => {
    if (get().view === 'approach') set({ view: 'play' });
  },
  highlight: (highlighted) => set({ highlighted }),
  notify: (notice) => set({ notice }),
  record: (id, score) => {
    const { best } = get();
    if (score <= (best[id] ?? 0)) return false;
    const next = { ...best, [id]: score };
    set({ best: next });
    saveRecords(next);
    return true;
  },
}));
