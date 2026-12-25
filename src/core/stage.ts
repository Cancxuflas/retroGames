import { create } from 'zustand';

const isTouch = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

/** Estado del único Canvas 3D. Cada zona lo ajusta mientras está montada. */
interface StageState {
  status: 'loading' | 'ready' | 'failed';
  /** Niveles de calidad: 2 completo · 1 sin reflejos · 0 además a menor resolución. */
  quality: number;
  /** La zona queda tapada: no se gasta GPU en ella. */
  paused: boolean;
  /** El ratón está sobre algo que se puede pulsar. */
  pointing: boolean;
}

export const useStage = create<StageState>()(() => ({
  status: 'loading',
  quality: isTouch() ? 1 : 2,
  paused: false,
  pointing: false,
}));

export const lowerQuality = () =>
  useStage.setState(({ quality }) => ({ quality: Math.max(0, quality - 1) }));
