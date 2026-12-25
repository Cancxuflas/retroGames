import { lazy } from 'react';
import type { OpenZone, Zone } from './types';

/** Para añadir una zona: crea su carpeta y regístrala aquí. Se descarga solo al entrar. */
export const ZONES: readonly Zone[] = [
  {
    id: 'sala-neon',
    status: 'open',
    title: 'Sala Neón',
    description: 'Una sala recreativa con siete máquinas para jugar.',
    loading: 'Encendiendo las máquinas…',
    Scene: lazy(() => import('./arcade/Scene')),
    Interface: lazy(() => import('./arcade/Interface')),
  },
];

/** Zona que se abre con la dirección vacía o desconocida. */
const HOME = 'sala-neon';

export function openZone(id: string | undefined): OpenZone | null {
  const zone = ZONES.find((candidate) => candidate.id === id);
  return zone?.status === 'open' ? zone : null;
}

export const homeZone = (): OpenZone => openZone(HOME)!;
