import { create } from 'zustand';
import { GITHUB_USER, PROJECTS } from '../../../config/projects';
import { fetchSnapshot, isSnapshot, RateLimitError, type Snapshot } from './github';

interface ProjectsState {
  status: 'idle' | 'loading' | 'ready' | 'failed';
  snapshot: Snapshot | null;
  refreshing: boolean;
  /** Por qué no se ha podido actualizar. */
  problem: string | null;
  /** Lee los datos guardados al publicar; solo si faltan pregunta a GitHub. */
  load: () => Promise<void>;
  /** Pregunta a GitHub desde el navegador, sin clave. */
  refresh: () => Promise<void>;
}

export const useProjects = create<ProjectsState>()((set, get) => ({
  status: 'idle',
  snapshot: null,
  refreshing: false,
  problem: null,
  load: async () => {
    if (get().status === 'loading' || get().status === 'ready') return;
    set({ status: 'loading' });
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}data/github.json`);
      const saved: unknown = await response.json();
      if (!isSnapshot(saved)) throw new Error('Datos con otro formato');
      set({ status: 'ready', snapshot: saved });
    } catch {
      await get().refresh();
      if (!get().snapshot) set({ status: 'failed' });
    }
  },
  refresh: async () => {
    if (get().refreshing) return;
    set({ refreshing: true, problem: null });
    try {
      const snapshot = await fetchSnapshot(GITHUB_USER, PROJECTS.map(({ repo }) => repo), (url, init) => fetch(url, init));
      set({ snapshot, status: 'ready' });
    } catch (error) {
      set({
        problem:
          error instanceof RateLimitError
            ? 'GitHub ha limitado las consultas desde tu conexión. Prueba dentro de una hora.'
            : 'No se ha podido conectar con GitHub.',
      });
    } finally {
      set({ refreshing: false });
    }
  },
}));
