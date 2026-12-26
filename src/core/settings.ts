import { create } from 'zustand';
import { setMuted, setVolume } from '../engine/audio';
import { readSaved, writeSaved } from './storage';

export const SETTINGS_KEY = 'centro-ajustes';
/** Hasta la primera versión con zonas, el silencio se guardaba junto a los récords. */
const LEGACY_KEY = 'extra-life';

interface Settings {
  muted: boolean;
  /** De 0 a 1. */
  volume: number;
}

export function loadSettings(): Settings {
  const saved = readSaved(SETTINGS_KEY);
  const volume = typeof saved.volume === 'number' ? Math.max(0, Math.min(1, saved.volume)) : 1;
  if (typeof saved.muted === 'boolean') return { muted: saved.muted, volume };
  const settings = { muted: readSaved(LEGACY_KEY).muted === true, volume };
  saveSettings(settings);
  return settings;
}

const saveSettings = ({ muted, volume }: Settings) => writeSaved(SETTINGS_KEY, { version: 1, muted, volume });

interface SettingsState extends Settings {
  toggleMuted: () => void;
  setVolume: (volume: number) => void;
}

export const useSettings = create<SettingsState>()((set, get) => {
  const initial = loadSettings();
  setMuted(initial.muted);
  setVolume(initial.volume);
  return {
    ...initial,
    toggleMuted: () => {
      const muted = !get().muted;
      setMuted(muted);
      set({ muted });
      saveSettings(get());
    },
    setVolume: (volume) => {
      setVolume(volume);
      set({ volume });
      saveSettings(get());
    },
  };
});
