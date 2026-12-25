import { create } from 'zustand';

/**
 * La dirección vive tras la almohadilla (`#/zona/detalle`): así una recarga siempre
 * pide el mismo archivo y funciona en GitHub Pages con cualquier ruta base.
 */
export type Path = readonly string[];

export function parseHash(hash: string): Path {
  return hash
    .replace(/^#?\/?/, '')
    .split('/')
    .filter(Boolean)
    .map((part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    });
}

export const toHash = (path: Path) => `#/${path.map(encodeURIComponent).join('/')}`;

/** Lo que se usa del navegador; se inyecta para poder probar la navegación en Node. */
export interface NavigationHost {
  location: { readonly hash: string };
  history: Pick<History, 'state' | 'pushState' | 'replaceState' | 'back'>;
  addEventListener: (type: 'popstate', listener: () => void) => void;
}

interface NavigationState {
  path: Path;
  /** Abre una dirección nueva; el botón Atrás vuelve a la actual. */
  go: (path: Path) => void;
  /** Corrige la dirección sin añadir un paso al historial. */
  replace: (path: Path) => void;
  /** Sube un nivel: de una partida a la sala, y de la sala al mapa. */
  up: () => void;
}

export function createNavigation(host: NavigationHost) {
  return create<NavigationState>()((set, get) => {
    /** Evita que dos pulsaciones seguidas retrocedan dos pasos. */
    let returning = false;
    host.addEventListener('popstate', () => {
      returning = false;
      set({ path: parseHash(host.location.hash) });
    });

    const move = (method: 'pushState' | 'replaceState', path: Path, fromParent: boolean) => {
      try {
        host.history[method]({ fromParent }, '', toHash(path));
      } catch {
        // Algunos iframes no dejan tocar el historial: se navega igual, sin dirección.
      }
      set({ path });
    };

    return {
      path: parseHash(host.location.hash),
      go: (path) => {
        const parent = toHash(path.slice(0, -1)) === toHash(get().path);
        move('pushState', path, parent);
      },
      replace: (path) => move('replaceState', path, false),
      up: () => {
        if (returning) return;
        const { path } = get();
        if (path.length === 0) return;
        const state = host.history.state as { fromParent?: boolean } | null;
        // Si se llegó desde el nivel de arriba, volver no debe alargar el historial.
        const inSync = toHash(parseHash(host.location.hash)) === toHash(path);
        if (state?.fromParent && inSync) {
          returning = true;
          host.history.back();
        } else move('replaceState', path.slice(0, -1), false);
      },
    };
  });
}
