import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadSettings, SETTINGS_KEY } from '../src/core/settings';
import { loadRecords, RECORDS_KEY, useArcade } from '../src/zones/arcade/store';

const saved = new Map<string, string>();
beforeEach(() => {
  saved.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
  });
});
const stored = (key: string) => JSON.parse(saved.get(key)!);

describe('Datos guardados', () => {
  it('conserva los récords y el silencio de la primera versión', () => {
    saved.set('sala-neon', JSON.stringify({ best: { duel: 1234, swarm: 777 }, muted: true }));
    expect(loadRecords()).toEqual({ duel: 1234, swarm: 777 });
    expect(loadSettings()).toEqual({ muted: true, volume: 1 });
  });

  it('un récord nuevo no borra los demás ni el silencio heredado', () => {
    saved.set('sala-neon', JSON.stringify({ best: { duel: 1234 }, muted: true }));
    loadSettings();
    useArcade.setState({ best: loadRecords() });
    expect(useArcade.getState().record('duel', 1000)).toBe(false);
    expect(useArcade.getState().record('swarm', 50)).toBe(true);
    expect(stored(RECORDS_KEY)).toEqual({ version: 2, best: { duel: 1234, swarm: 50 } });
    expect(loadSettings()).toEqual({ muted: true, volume: 1 });
    expect(stored(SETTINGS_KEY)).toEqual({ version: 1, muted: true, volume: 1 });
  });

  it('descarta lo que no son puntuaciones y no se rompe con datos dañados', () => {
    saved.set('sala-neon', JSON.stringify({ best: { duel: 'mucho', swarm: 5 } }));
    expect(loadRecords()).toEqual({ swarm: 5 });
    for (const broken of ['{', 'null', '3', '{"best":4}']) {
      saved.set('sala-neon', broken);
      expect(loadRecords()).toEqual({});
    }
  });

  it('recuerda el volumen y corrige valores imposibles', () => {
    saved.set(SETTINGS_KEY, JSON.stringify({ version: 1, muted: false, volume: 0.4 }));
    expect(loadSettings()).toEqual({ muted: false, volume: 0.4 });
    saved.set(SETTINGS_KEY, JSON.stringify({ version: 1, muted: false, volume: 9 }));
    expect(loadSettings().volume).toBe(1);
  });

  it('funciona sin almacenamiento', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(loadRecords()).toEqual({});
    expect(loadSettings()).toEqual({ muted: false, volume: 1 });
  });
});
