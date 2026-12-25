import { writeFileSync } from 'node:fs';
import { GITHUB_USER, PROJECTS } from '../src/config/projects.ts';
import { fetchSnapshot } from '../src/zones/bedroom/computer/github.ts';

/**
 * Guarda los datos públicos de GitHub junto a la web. En la publicación usa la clave temporal
 * de Actions, que no sale de aquí. Si GitHub falla se publica con los últimos datos buenos.
 */
const FILE = new URL('../public/data/github.json', import.meta.url);

try {
  const names = PROJECTS.map(({ repo }) => repo);
  const snapshot = await fetchSnapshot(GITHUB_USER, names, fetch, process.env.GITHUB_TOKEN);
  writeFileSync(FILE, `${JSON.stringify(snapshot, null, 2)}\n`);
  const missing = names.filter((name) => !snapshot.repos.some((repo) => repo.name.toLowerCase() === name.toLowerCase()));
  if (missing.length) console.warn(`::warning::GitHub no enseña estos proyectos: ${missing.join(', ')}`);
  console.log(`Proyectos actualizados: ${snapshot.repos.map(({ name }) => name).join(', ')}`);
} catch (error) {
  console.warn(`::warning::No se han podido actualizar los datos de GitHub: ${String(error)}`);
}
