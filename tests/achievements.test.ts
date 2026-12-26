import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ACHIEVEMENTS, FAVORITE_PETS, FRIEND_PETS, PINBALL_GOAL } from '../src/achievements/list';
import { ACHIEVEMENTS_KEY, countPet, dismissNews, loadProgress, unlock, useAchievements, visitZone } from '../src/achievements/store';
import { GAMES } from '../src/games/registry';
import { rewards } from '../src/zones/arcade/rewards';

const saved = new Map<string, string>();
beforeEach(() => {
  saved.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
  });
  useAchievements.setState({ ...loadProgress(), news: [] });
});
const state = useAchievements.getState;

describe('Logros', () => {
  it('las zonas visitadas con su nombre antiguo siguen contando', () => {
    saved.set(ACHIEVEMENTS_KEY, JSON.stringify({ zones: ['sala-neon'] }));
    expect(loadProgress().zones).toEqual(['extra-life']);
  });

  it('no hay dos con el mismo identificador', () => {
    expect(new Set(ACHIEVEMENTS.map(({ id }) => id)).size).toBe(ACHIEVEMENTS.length);
  });

  it('cada uno se consigue y se anuncia una sola vez, y se guarda', () => {
    unlock('oscuras');
    unlock('oscuras');
    unlock('moneda');
    expect(state().news).toEqual(['oscuras', 'moneda']);
    dismissNews();
    expect(state().news).toEqual(['moneda']);
    expect([...loadProgress().unlocked].sort()).toEqual(['moneda', 'oscuras']);
  });

  it('cuenta las caricias entre visitas', () => {
    for (let i = 1; i < FRIEND_PETS; i++) countPet();
    expect(state().unlocked).toEqual([]);
    useAchievements.setState(loadProgress());
    countPet();
    expect(state().unlocked).toEqual(['amigo']);
    for (let i = FRIEND_PETS; i < FAVORITE_PETS; i++) countPet();
    expect(state().unlocked).toEqual(['amigo', 'favorito']);
  });

  it('visitar dos veces la misma zona no cuenta como dos', () => {
    visitZone('a', ['a', 'b']);
    visitZone('a', ['a', 'b']);
    expect(state().unlocked).toEqual([]);
    visitZone('b', ['a', 'b']);
    expect(state().unlocked).toEqual(['paseo']);
  });

  it('unos datos estropeados no rompen nada', () => {
    saved.set(ACHIEVEMENTS_KEY, JSON.stringify({ unlocked: ['moneda', 'inventado', 7], pets: 'x', zones: null }));
    expect(loadProgress()).toEqual({ unlocked: ['moneda'], pets: 0, zones: [], programs: [] });
  });
});

describe('Logros de una partida', () => {
  const lost = { score: 500, isOver: true };
  it('terminar vale; abandonar, no', () => {
    expect(rewards('swarm', lost, {}, { swarm: 500 })).toEqual(['moneda']);
    expect(rewards('swarm', { ...lost, isOver: false }, {}, { swarm: 500 })).toEqual([]);
  });

  it('superarse exige un récord anterior', () => {
    expect(rewards('swarm', lost, { swarm: 400 }, { swarm: 500 })).toContain('superacion');
    expect(rewards('swarm', lost, { swarm: 500 }, { swarm: 500 })).not.toContain('superacion');
  });

  it('ganar cuenta en los juegos que se ganan', () => {
    expect(rewards('duel', { ...lost, won: true }, {}, {})).toContain('torneo');
    expect(rewards('racer', { ...lost, won: true }, {}, {})).toContain('carrera');
    expect(rewards('racer', { ...lost, won: false }, {}, {})).not.toContain('carrera');
    expect(rewards('pinball', { score: PINBALL_GOAL, isOver: true }, {}, {})).toContain('millon');
  });

  it('puntuar en todas las máquinas tiene premio', () => {
    const all = Object.fromEntries(GAMES.map(({ id }) => [id, 1]));
    expect(rewards('swarm', lost, all, all)).toContain('maquinas');
    expect(rewards('swarm', lost, {}, { ...all, duel: 0 })).not.toContain('maquinas');
  });
});
