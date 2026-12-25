import type { ProjectEntry } from '../../../config/projects.ts';

/** Lo único que se guarda de cada repositorio: datos públicos y nada más. */
export interface Repo {
  name: string;
  description: string | null;
  url: string;
  homepage: string | null;
  createdAt: string;
  pushedAt: string;
  archived: boolean;
  /** Bytes de código en cada lenguaje. */
  languages: Record<string, number>;
}

export interface Snapshot {
  version: 1;
  updatedAt: string;
  profile: { login: string; name: string | null; url: string };
  repos: Repo[];
}

/** GitHub limita las consultas sin identificar a 60 por hora y dirección. */
export class RateLimitError extends Error {}

type Json = Record<string, unknown>;
type Fetch = (url: string, init?: { headers: Record<string, string> }) => Promise<Pick<Response, 'ok' | 'status' | 'json'>>;

/** Pide a GitHub el perfil y los repositorios indicados. Lo usan la publicación y el navegador. */
export async function fetchSnapshot(user: string, names: readonly string[], request: Fetch, token?: string): Promise<Snapshot> {
  const ask = async (path: string): Promise<Json | null> => {
    const response = await request(`https://api.github.com/${path}`, {
      headers: { Accept: 'application/vnd.github+json', ...(token && { Authorization: `Bearer ${token}` }) },
    });
    if (response.ok) return (await response.json()) as Json;
    if (response.status === 404) return null;
    if (response.status === 403 || response.status === 429) throw new RateLimitError();
    throw new Error(`GitHub ha respondido ${response.status}`);
  };
  const [profile, ...repos] = await Promise.all([
    ask(`users/${user}`),
    ...names.map(async (name): Promise<Repo | null> => {
      const [repo, languages] = await Promise.all([ask(`repos/${user}/${name}`), ask(`repos/${user}/${name}/languages`)]);
      // Con la clave de la publicación también se verían los privados: esos no se enseñan.
      if (!repo || repo.private) return null;
      return {
        name: String(repo.name),
        description: (repo.description as string) || null,
        url: String(repo.html_url),
        homepage: (repo.homepage as string) || null,
        createdAt: String(repo.created_at),
        pushedAt: String(repo.pushed_at),
        archived: repo.archived === true,
        languages: (languages ?? {}) as Record<string, number>,
      };
    }),
  ]);
  if (!profile) throw new Error('El perfil no existe');
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    profile: { login: String(profile.login), name: (profile.name as string) || null, url: String(profile.html_url) },
    repos: repos.filter((repo) => repo !== null),
  };
}

/** Comprueba que un archivo guardado tiene la forma esperada. */
export function isSnapshot(value: unknown): value is Snapshot {
  const { version, updatedAt, profile, repos } = (value ?? {}) as Partial<Snapshot>;
  return version === 1 && !Number.isNaN(Date.parse(updatedAt ?? '')) && typeof profile?.url === 'string' && Array.isArray(repos);
}

export interface Project extends ProjectEntry {
  /** `null` si GitHub no lo enseña: borrado, renombrado o privado. */
  live: Repo | null;
}

/** Une lo escrito a mano con lo que dice GitHub; los destacados van primero. */
export const combine = (entries: readonly ProjectEntry[], snapshot: Snapshot | null): Project[] =>
  entries
    .map((entry) => ({
      ...entry,
      live: snapshot?.repos.find(({ name }) => name.toLowerCase() === entry.repo.toLowerCase()) ?? null,
    }))
    .sort((a, b) => Number(b.featured ?? false) - Number(a.featured ?? false));

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Busca sin distinguir mayúsculas ni tildes, y filtra por lenguaje. */
export const search = (projects: readonly Project[], text: string, language: string | null): Project[] =>
  projects.filter(({ title, repo, summary, stack = [], live }) => {
    if (language && !(live && language in live.languages)) return false;
    const everything = plain([title, repo, summary ?? live?.description ?? '', ...stack, ...Object.keys(live?.languages ?? {})].join(' '));
    return plain(text).split(/\s+/).every((word) => everything.includes(word));
  });

/** Reparto por lenguaje en tanto por ciento, de mayor a menor. Lo que no llega al 1 % se agrupa. */
export function shares(languages: Record<string, number>): [name: string, percent: number][] {
  const total = Object.values(languages).reduce((sum, bytes) => sum + bytes, 0);
  if (!total) return [];
  const all = Object.entries(languages)
    .map(([name, bytes]): [string, number] => [name, (bytes / total) * 100])
    .sort((a, b) => b[1] - a[1]);
  const visible = all.filter(([, percent]) => percent >= 1);
  const rest = all.filter(([, percent]) => percent < 1).reduce((sum, [, percent]) => sum + percent, 0);
  return rest > 0 ? [...visible, ['Otros', rest]] : visible;
}

const DAY = 86_400_000;
/** Se actualiza a diario: más de tres días sin hacerlo es que algo ha fallado. */
export const isStale = ({ updatedAt }: Snapshot, now = Date.now()) => now - Date.parse(updatedAt) > 3 * DAY;
