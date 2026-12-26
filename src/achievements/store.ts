import { create } from 'zustand';
import { readSaved, writeSaved } from '../core/storage';
import { currentZoneId } from '../zones/renamed';
import { ACHIEVEMENTS, type AchievementId, FAVORITE_PETS, FRIEND_PETS } from './list';

export const ACHIEVEMENTS_KEY = 'centro-logros';

interface Progress {
  unlocked: readonly AchievementId[];
  pets: number;
  zones: readonly string[];
  programs: readonly string[];
}

const strings = (value: unknown) =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

export function loadProgress(): Progress {
  const saved = readSaved(ACHIEVEMENTS_KEY);
  const unlocked = strings(saved.unlocked);
  return {
    unlocked: ACHIEVEMENTS.map(({ id }) => id).filter((id) => unlocked.includes(id)),
    pets: typeof saved.pets === 'number' && saved.pets > 0 ? Math.floor(saved.pets) : 0,
    zones: strings(saved.zones).map(currentZoneId),
    programs: strings(saved.programs),
  };
}

interface AchievementsState extends Progress {
  /** Conseguidos que aún no se han anunciado, en orden. */
  news: readonly AchievementId[];
}

export const useAchievements = create<AchievementsState>()(() => ({ ...loadProgress(), news: [] }));

function update(change: Partial<Progress>) {
  useAchievements.setState(change);
  const { unlocked, pets, zones, programs } = useAchievements.getState();
  writeSaved(ACHIEVEMENTS_KEY, { version: 1, unlocked, pets, zones, programs });
}

export function unlock(id: AchievementId) {
  const { unlocked, news } = useAchievements.getState();
  if (unlocked.includes(id)) return;
  useAchievements.setState({ news: [...news, id] });
  update({ unlocked: [...unlocked, id] });
}

/** El anuncio que estaba en pantalla ya se ha visto. */
export const dismissNews = () => useAchievements.setState(({ news }) => ({ news: news.slice(1) }));

export function countPet() {
  const pets = useAchievements.getState().pets + 1;
  update({ pets });
  if (pets >= FRIEND_PETS) unlock('amigo');
  if (pets >= FAVORITE_PETS) unlock('favorito');
}

/** Apunta algo visitado y dice si con eso ya están todos los de `all`. */
function visit(kind: 'zones' | 'programs', id: string, all: readonly string[]): boolean {
  const seen = useAchievements.getState()[kind];
  const next = seen.includes(id) ? seen : [...seen, id];
  if (next !== seen) update({ [kind]: next });
  return all.every((item) => next.includes(item));
}

export function visitZone(id: string, all: readonly string[]) {
  if (visit('zones', id, all)) unlock('paseo');
}

export function visitProgram(id: string, all: readonly string[]) {
  if (visit('programs', id, all)) unlock('cotilla');
}
