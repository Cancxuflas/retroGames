import { lazy } from 'react';
import { currentZoneId } from './renamed';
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
      at: [3.9, -5.9],
      facing: 0,
      size: [8.4, 4.2, 5],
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
      at: [-7.8, 0.4],
      facing: Math.PI / 2,
      size: [5, 4.4, 4.6],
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
      at: [-6, -5.9],
      facing: 0,
      size: [7, 4.2, 5],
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
      at: [-7.8, 6],
      facing: Math.PI / 2,
      size: [4.6, 3.4, 4.6],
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
      at: [7, 4.6],
      facing: 0,
      size: [4.2, 3.2, 4.2],
      color: '#7cc7ff',
      Building: lazy(() => import('./upcoming/Cafe')),
    },
  },
];

/** Acepta también las direcciones antiguas de zonas que han cambiado de nombre. */
export function openZone(id: string | undefined): OpenZone | null {
  const current = id === undefined ? id : currentZoneId(id);
  const zone = ZONES.find((candidate) => candidate.id === current);
  return zone?.status === 'open' ? zone : null;
}
