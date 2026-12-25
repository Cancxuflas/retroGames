import type { Game } from './types';

/**
 * Partida en curso, para que la sala pueda mostrarla en 3D. No está en el almacén de
 * React a propósito: cambia sesenta veces por segundo y se lee en cada fotograma.
 */
export const live: {
  game: Game | null;
  /** Parte de la ventana libre para la mesa, en píxeles. */
  area: { top: number; bottom: number; left: number; right: number } | null;
} = { game: null, area: null };
