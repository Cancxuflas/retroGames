import { create } from 'zustand';
import { visitProgram } from '../../../achievements/store';
import { readSaved, writeSaved } from '../../../core/storage';
import { PROGRAMS } from './registry';
import { WALLPAPERS } from './wallpapers';
import * as manager from './windows';

export const DESKTOP_KEY = 'centro-escritorio';

function loadWallpaper(): string {
  const { wallpaper } = readSaved(DESKTOP_KEY);
  return WALLPAPERS.find(({ id }) => id === wallpaper)?.id ?? WALLPAPERS[0]!.id;
}

interface DesktopState {
  /** Solo se ve arrancar la primera vez de cada visita. */
  booted: boolean;
  wallpaper: string;
  windows: manager.Windows;
  /** Lo que mide el escritorio, sin la barra de tareas. */
  area: manager.Size;
  open: (id: string) => void;
  /** Aplica una operación de `windows.ts`. */
  apply: (change: (windows: manager.Windows, area: manager.Size) => manager.Windows) => void;
  resizeArea: (area: manager.Size) => void;
  setWallpaper: (id: string) => void;
}

/** Vive fuera de la pantalla: al levantarse y volver, todo sigue como estaba. */
export const useDesktop = create<DesktopState>()((set, get) => ({
  booted: false,
  wallpaper: loadWallpaper(),
  windows: manager.EMPTY,
  area: { width: 1000, height: 600 },
  open: (id) => {
    const program = PROGRAMS.find((candidate) => candidate.id === id);
    if (!program) return;
    get().apply((windows, area) => manager.open(windows, id, program.size, area));
    visitProgram(id, PROGRAMS.map((item) => item.id));
  },
  apply: (change) => set(({ windows, area }) => ({ windows: change(windows, area) })),
  resizeArea: (area) => set(({ windows }) => ({ area, windows: manager.refit(windows, area) })),
  setWallpaper: (wallpaper) => {
    set({ wallpaper });
    writeSaved(DESKTOP_KEY, { version: 1, wallpaper });
  },
}));
