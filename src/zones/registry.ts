import { lazy } from 'react';
import { TERRACE_HEIGHT } from './map/layout';
import type { OpenZone, Zone, ZoneModule } from './types';

const arcade = {
  Scene: () => import('./arcade/Scene'),
  Interface: () => import('./arcade/Interface'),
};

const bedroom = {
  Scene: () => import('./bedroom/Scene'),
  Interface: () => import('./bedroom/Interface'),
};

/** Punto de partida: la dirección vacía. */
export const MAP: ZoneModule = {
  id: '',
  title: 'Mapa',
  loading: 'Abriendo las puertas…',
  Scene: lazy(() => import('./map/Scene')),
  Interface: lazy(() => import('./map/Interface')),
};

/** Para añadir una zona: crea su carpeta y regístrala aquí. Se descarga solo al entrar. */
export const ZONES: readonly Zone[] = [
  {
    id: 'extra-life',
    status: 'open',
    title: 'Extra Life',
    description: 'Ocho máquinas para jugar, una con peluches de premio.',
    loading: 'Encendiendo las máquinas…',
    Scene: lazy(arcade.Scene),
    Interface: lazy(arcade.Interface),
    preload: () => Promise.all([arcade.Scene(), arcade.Interface()]),
    place: {
      at: [1.9, -2],
      level: 0,
      facing: -0.17,
      size: [8.5, 4.4, 4.9],
      color: '#ff4fb0',
      Building: lazy(() => import('./arcade/Building')),
    },
  },
  {
    id: 'habitacion',
    status: 'open',
    title: 'Mi habitación',
    description: 'Mi cuarto, con mi ordenador y mi gato Derek.',
    loading: 'Abriendo la puerta…',
    Scene: lazy(bedroom.Scene),
    Interface: lazy(bedroom.Interface),
    preload: () => Promise.all([bedroom.Scene(), bedroom.Interface()]),
    place: {
      at: [-11.1, 4.9],
      level: 0,
      facing: 0.55,
      size: [6.2, 4.4, 4.6],
      color: '#ffb35c',
      Building: lazy(() => import('./bedroom/Building')),
    },
  },
  {
    id: 'cine',
    status: 'soon',
    title: 'Cine',
    description: 'Una sala de proyecciones.',
    place: {
      at: [10.5, -6.7],
      level: TERRACE_HEIGHT,
      facing: -0.34,
      size: [6.6, 4.6, 5],
      color: '#ff6b5e',
      Building: lazy(() => import('./upcoming/Cinema')),
    },
  },
  {
    id: 'biblioteca',
    status: 'soon',
    title: 'Biblioteca',
    description: 'Un rincón tranquilo para leer.',
    place: {
      at: [-8.3, -6.6],
      level: TERRACE_HEIGHT,
      facing: 0.36,
      size: [6, 3.4, 4.4],
      color: '#6fd3a8',
      Building: lazy(() => import('./upcoming/Library')),
    },
  },
  {
    id: 'cafeteria',
    status: 'soon',
    title: 'Cafetería',
    description: 'El sitio donde hacer una pausa.',
    place: {
      at: [9.6, 3.2],
      level: 0,
      facing: -0.5,
      size: [4.2, 3.2, 4.2],
      color: '#7cc7ff',
      Building: lazy(() => import('./upcoming/Cafe')),
    },
  },
];

export function openZone(id: string | undefined): OpenZone | null {
  const zone = ZONES.find((candidate) => candidate.id === id);
  return zone?.status === 'open' ? zone : null;
}
