import { create } from 'zustand';
import { setMuted } from './engine/audio';
import type { GameId } from './games/registry';

const STORAGE_KEY = 'sala-neon';

interface Saved {
  best: Partial<Record<GameId, number>>;
  muted: boolean;
}

/** El almacenamiento puede estar bloqueado (modo privado, iframes): nunca debe romper la sala. */
function load(): Saved {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<Saved>;
    return { best: saved.best ?? {}, muted: saved.muted ?? false };
  } catch {
    return { best: {}, muted: false };
  }
}

function save({ best, muted }: Saved) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ best, muted }));
  } catch {
    // Sin almacenamiento, los récords duran lo que dure la visita.
  }
}

/** `room`: mirando la sala · `approach`: la cámara va hacia la máquina · `play`: jugando. */
type View = 'room' | 'approach' | 'play';

interface ArcadeState extends Saved {
  view: View;
  gameId: GameId | null;
  /** Máquina señalada con el ratón o con el foco del teclado. */
  highlighted: string | null;
  notice: string | null;
  select: (id: GameId) => void;
  arrive: () => void;
  leave: () => void;
  highlight: (machine: string | null) => void;
  notify: (message: string | null) => void;
  toggleMuted: () => void;
  /** Guarda la puntuación y dice si es un récord. */
  record: (id: GameId, score: number) => boolean;
}

const initial = load();
setMuted(initial.muted);

export const useArcade = create<ArcadeState>()((set, get) => ({
  ...initial,
  view: 'room',
  gameId: null,
  highlighted: null,
  notice: null,
  select: (id) => {
    if (get().view === 'room') set({ view: 'approach', gameId: id, highlighted: null, notice: null });
  },
  arrive: () => {
    if (get().view === 'approach') set({ view: 'play' });
  },
  leave: () => set({ view: 'room', gameId: null }),
  highlight: (highlighted) => set({ highlighted }),
  notify: (notice) => set({ notice }),
  toggleMuted: () => {
    const muted = !get().muted;
    setMuted(muted);
    set({ muted });
    save({ best: get().best, muted });
  },
  record: (id, score) => {
    const { best, muted } = get();
    if (score <= (best[id] ?? 0)) return false;
    const next = { ...best, [id]: score };
    set({ best: next });
    save({ best: next, muted });
    return true;
  },
}));
