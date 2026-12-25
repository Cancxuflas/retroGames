import { type ComponentType, lazy } from 'react';
import { TROPHY } from '../../../achievements/Trophy';
import type { Size } from './windows';

export interface Program {
  /** Aparece en la dirección: no debe cambiar una vez publicado. */
  id: string;
  title: string;
  /** Trazo del icono, en una cuadrícula de 24. */
  icon: string;
  color: string;
  size: Size;
  Component: ComponentType;
}

/** Para añadir un programa: crea su componente y regístralo aquí. Se descarga al abrirlo. */
export const PROGRAMS: readonly Program[] = [
  {
    id: 'proyectos',
    title: 'Proyectos',
    icon: 'M3 6h6l2 2.5h10V19H3zM10 11.5 7.8 14l2.2 2.5M14 11.5l2.2 2.5-2.2 2.5',
    color: '#a8492f',
    size: { width: 780, height: 500 },
    Component: lazy(() => import('./programs/Projects')),
  },
  {
    id: 'contacto',
    title: 'Contacto',
    icon: 'M3 6h18v12H3zM3 7l9 6.5L21 7',
    color: '#3f7f63',
    size: { width: 460, height: 380 },
    Component: lazy(() => import('./programs/Contact')),
  },
  {
    id: 'logros',
    title: 'Logros',
    icon: TROPHY,
    color: '#8a5fb0',
    size: { width: 560, height: 480 },
    Component: lazy(() => import('./programs/Achievements')),
  },
  {
    id: 'notas',
    title: 'Notas',
    icon: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h5',
    color: '#e3a857',
    size: { width: 620, height: 400 },
    Component: lazy(() => import('./programs/Notes')),
  },
  {
    id: 'records',
    title: 'Récords',
    icon: 'M4 20V11h4v9M10 20V4h4v16M16 20v-6h4v6M3 20h18',
    color: '#cf6a50',
    size: { width: 480, height: 440 },
    Component: lazy(() => import('./programs/Records')),
  },
  {
    id: 'ajustes',
    title: 'Ajustes',
    icon: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
    color: '#5f8f88',
    size: { width: 460, height: 400 },
    Component: lazy(() => import('./programs/Settings')),
  },
  {
    id: 'acerca',
    title: 'Acerca de',
    icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.2v.1',
    color: '#6d7fb0',
    size: { width: 500, height: 420 },
    Component: lazy(() => import('./programs/About')),
  },
];
