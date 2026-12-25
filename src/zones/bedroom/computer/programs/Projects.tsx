import { type CSSProperties, useEffect, useMemo, useState } from 'react';
import { GITHUB_USER, PROJECTS } from '../../../../config/projects';
import { combine, isStale, type Project, search, shares } from '../github';
import { useProjects } from '../projects';

/** Con pocos proyectos, buscar estorba más que ayuda. */
const SEARCH_FROM = 4;
const TONES = ['#a8492f', '#5f8f88', '#e3a857', '#6d7fb0', '#8a4f5e', '#9a8f9c'];

const day = (iso: string) => new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });

function Languages({ languages }: { languages: Record<string, number> }) {
  const parts = shares(languages);
  if (!parts.length) return null;
  return (
    <div className="languages">
      <div aria-hidden="true">
        {parts.map(([name, percent], i) => (
          <i key={name} style={{ flexGrow: percent, background: TONES[i % TONES.length] }} />
        ))}
      </div>
      <ul aria-label="Lenguajes">
        {parts.map(([name, percent], i) => (
          <li key={name} style={{ '--color': TONES[i % TONES.length] } as CSSProperties}>
            {name} {percent.toLocaleString('es', { maximumFractionDigits: 0 })} %
          </li>
        ))}
      </ul>
    </div>
  );
}

function Detail({ project, isLoaded }: { project: Project; isLoaded: boolean }) {
  const { title, summary, highlights, stack, demo, live, featured } = project;
  const demoUrl = demo?.kind === 'tab' ? demo.url : live?.homepage;
  return (
    <article className="project" aria-label={title}>
      <h3>
        {title}
        {featured && <span className="badge">Destacado</span>}
        {live?.archived && <span className="badge">Archivado</span>}
      </h3>
      <p>{summary ?? live?.description ?? 'Este proyecto aún no tiene descripción.'}</p>
      {live && (
        <p className="links">
          <a href={live.url} target="_blank" rel="noopener noreferrer">
            Ver el código en GitHub
          </a>
          {demoUrl && (
            <a href={demoUrl} target="_blank" rel="noopener noreferrer">
              Abrir la demo
            </a>
          )}
        </p>
      )}
      {highlights && (
        <ul className="highlights">
          {highlights.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      )}
      {stack && (
        <ul className="stack" aria-label="Tecnologías">
          {stack.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      )}
      {live && (
        <>
          <Languages languages={live.languages} />
          <p className="dates">
            En GitHub desde el {day(live.createdAt)}. Último cambio, el {day(live.pushedAt)}.
          </p>
        </>
      )}
      {!live && isLoaded && <p className="dates">Ahora mismo su código no está a la vista en GitHub.</p>}
    </article>
  );
}

export default function Projects() {
  const { status, snapshot, refreshing, problem, load, refresh } = useProjects();
  const [text, setText] = useState('');
  const [language, setLanguage] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => void load(), [load]);

  const projects = useMemo(() => combine(PROJECTS, snapshot), [snapshot]);
  const languages = useMemo(
    () => [...new Set(projects.flatMap(({ live }) => Object.keys(live?.languages ?? {})))].sort(),
    [projects],
  );
  const found = search(projects, text, language);
  const current = found.find(({ repo }) => repo === selected) ?? found[0];

  return (
    <div className={projects.length > 1 ? 'projects' : 'projects single'} aria-busy={status === 'loading' || refreshing}>
      {projects.length > 1 && (
        <div className="finder">
          {projects.length >= SEARCH_FROM && (
            <>
              <input type="search" aria-label="Buscar proyectos" placeholder="Buscar…" value={text} onChange={(event) => setText(event.target.value)} />
              <select aria-label="Lenguaje" value={language ?? ''} onChange={(event) => setLanguage(event.target.value || null)}>
                <option value="">Todos los lenguajes</option>
                {languages.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </>
          )}
          <ul aria-label="Proyectos">
            {found.map(({ repo, title }) => (
              <li key={repo}>
                <button type="button" aria-current={repo === current?.repo} onClick={() => setSelected(repo)}>
                  {title}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {current ? (
        <Detail key={current.repo} project={current} isLoaded={status === 'ready'} />
      ) : (
        <p className="empty">{projects.length ? 'Ningún proyecto coincide con la búsqueda.' : 'Todavía no hay proyectos que enseñar.'}</p>
      )}
      <footer>
        <a href={snapshot?.profile.url ?? `https://github.com/${GITHUB_USER}`} target="_blank" rel="noopener noreferrer">
          @{snapshot?.profile.login ?? GITHUB_USER}
        </a>
        <p role="status">
          {refreshing
            ? 'Preguntando a GitHub…'
            : (problem ??
              (snapshot
                ? `${isStale(snapshot) ? 'Datos sin actualizar desde el' : 'Datos de GitHub del'} ${day(snapshot.updatedAt)}`
                : 'Cargando los datos de GitHub…'))}
        </p>
        <button type="button" className={snapshot && isStale(snapshot) ? 'urgent' : undefined} disabled={refreshing || status === 'loading'} onClick={() => void refresh()}>
          Actualizar
        </button>
      </footer>
    </div>
  );
}
