import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PROJECTS } from '../src/config/projects';
import { combine, fetchSnapshot, isSnapshot, isStale, RateLimitError, search, shares, type Snapshot } from '../src/zones/bedroom/computer/github';

const RAW = {
  name: 'uno', html_url: 'https://github.com/yo/uno', description: '', homepage: '', private: false, archived: false,
  created_at: '2026-01-01T00:00:00Z', pushed_at: '2026-02-01T00:00:00Z', owner: { email: 'secreto' }, permissions: { admin: true },
};
/** GitHub de mentira: responde lo que se le indique para cada ruta. */
const github = (answers: Record<string, unknown>, seen: unknown[] = []) => async (url: string, init?: { headers: Record<string, string> }) => {
  const answer = answers[url.replace('https://api.github.com/', '')];
  seen.push(init?.headers.Authorization);
  const status = typeof answer === 'number' ? answer : answer ? 200 : 404;
  return { ok: status === 200, status, json: async () => answer };
};
const PROFILE = { login: 'yo', name: null, html_url: 'https://github.com/yo', email: 'secreto' };
const ANSWERS = { 'users/yo': PROFILE, 'repos/yo/uno': RAW, 'repos/yo/uno/languages': { Java: 3, HTML: 1 } };

describe('Datos de GitHub', () => {
  it('guarda solo lo público que se enseña, y nunca la clave', async () => {
    const seen: unknown[] = [];
    const snapshot = await fetchSnapshot('yo', ['uno'], github(ANSWERS, seen), 'clave');
    expect(seen).toContain('Bearer clave');
    expect(JSON.stringify(snapshot)).not.toMatch(/clave|secreto|admin/);
    expect(isSnapshot(snapshot)).toBe(true);
    expect(snapshot.repos[0]).toMatchObject({ name: 'uno', homepage: null, languages: { Java: 3 } });
  });

  it('un proyecto privado o borrado no se publica, y los demás siguen', async () => {
    const answers = { ...ANSWERS, 'repos/yo/oculto': { ...RAW, name: 'oculto', private: true } };
    const { repos } = await fetchSnapshot('yo', ['oculto', 'borrado', 'uno'], github(answers));
    expect(repos.map(({ name }) => name)).toEqual(['uno']);
  });

  it('distingue el límite de consultas de otros fallos', async () => {
    await expect(fetchSnapshot('yo', ['uno'], github({ ...ANSWERS, 'users/yo': 403 }))).rejects.toBeInstanceOf(RateLimitError);
    await expect(fetchSnapshot('yo', ['uno'], github({ ...ANSWERS, 'users/yo': 500 }))).rejects.toThrow('500');
  });

  it('el archivo incluido en la web es válido y solo trae proyectos elegidos', () => {
    const saved: unknown = JSON.parse(readFileSync(new URL('../public/data/github.json', import.meta.url), 'utf8'));
    expect(isSnapshot(saved)).toBe(true);
    const chosen = PROJECTS.map(({ repo }) => repo.toLowerCase());
    for (const { name } of (saved as Snapshot).repos) expect(chosen).toContain(name.toLowerCase());
  });

  it('avisa cuando los datos llevan más de tres días sin actualizarse', () => {
    const now = Date.parse('2026-06-10T00:00:00Z');
    const at = (updatedAt: string) => ({ updatedAt }) as Snapshot;
    expect(isStale(at('2026-06-08T00:00:00Z'), now)).toBe(false);
    expect(isStale(at('2026-06-01T00:00:00Z'), now)).toBe(true);
  });

  it('no acepta datos con otra forma', () => {
    for (const wrong of [null, {}, [], 'x', { version: 2 }, { version: 1, updatedAt: 'ayer' }]) expect(isSnapshot(wrong)).toBe(false);
  });
});

describe('Lista de proyectos', async () => {
  const snapshot = await fetchSnapshot('yo', ['uno'], github(ANSWERS));
  const projects = combine(
    [{ repo: 'dos', title: 'Dos', summary: 'Gestión de almacén' }, { repo: 'UNO', title: 'Uno', stack: ['Spring'], featured: true }],
    snapshot,
  );
  const titles = (text: string, language: string | null = null) => search(projects, text, language).map(({ title }) => title);

  it('los destacados van primero, y sin datos de GitHub se enseña igual', () => {
    expect(projects.map(({ title, live }) => [title, live?.name ?? null])).toEqual([['Uno', 'uno'], ['Dos', null]]);
    expect(combine([{ repo: 'uno', title: 'Uno' }], null)[0]!.live).toBeNull();
  });

  it('busca sin tildes ni mayúsculas, por palabras y tecnologías, y filtra por lenguaje', () => {
    expect(titles('')).toEqual(['Uno', 'Dos']);
    expect(titles('ALMACEN gestion')).toEqual(['Dos']);
    expect(titles('spring')).toEqual(['Uno']);
    expect(titles('', 'Java')).toEqual(['Uno']);
    expect(titles('almacén', 'Java')).toEqual([]);
  });

  it('el reparto de lenguajes suma cien y agrupa lo insignificante', () => {
    const parts = shares({ Java: 700, CSS: 295, Shell: 3, Make: 2 });
    expect(parts.map(([name]) => name)).toEqual(['Java', 'CSS', 'Otros']);
    expect(parts.reduce((sum, [, percent]) => sum + percent, 0)).toBeCloseTo(100);
    expect(shares({})).toEqual([]);
  });
});
