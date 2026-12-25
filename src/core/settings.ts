import { create } from 'zustand';
import { setMuted } from '../engine/audio';
import { readSaved, writeSaved } from './storage';

export const SETTINGS_KEY = 'centro-ajustes';
/** Hasta la primera versión con zonas, el silencio se guardaba junto a los récords. */
const LEGACY_KEY = 'sala-neon';

export function loadSettings(): { muted: boolean } {
  const saved = readSaved(SETTINGS_KEY);
  if (typeof saved.muted === 'boolean') return { muted: saved.muted };
  const settings = { muted: readSaved(LEGACY_KEY).muted === true };
  saveSettings(settings);
  return settings;
}

const saveSettings = (settings: { muted: boolean }) =>
  writeSaved(SETTINGS_KEY, { version: 1, ...settings });

interface SettingsState {
  muted: boolean;
  toggleMuted: () => void;
}

export const useSettings = create<SettingsState>()((set, get) => {
  const initial = loadSettings();
  setMuted(initial.muted);
  return {
    ...initial,
    toggleMuted: () => {
      const muted = !get().muted;
      setMuted(muted);
      set({ muted });
      saveSettings({ muted });
    },
  };
});
