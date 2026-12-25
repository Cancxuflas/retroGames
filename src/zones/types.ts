import type { ComponentType } from 'react';

interface ZoneInfo {
  /** Aparece en la dirección: no debe cambiar una vez publicada. */
  id: string;
  title: string;
  description: string;
}

export interface OpenZone extends ZoneInfo {
  status: 'open';
  /** Mensaje mientras se prepara. */
  loading: string;
  /** Contenido del Canvas 3D. Va aparte para que la interfaz funcione aunque falle. */
  Scene: ComponentType;
  /** Interfaz en HTML sobre la escena. */
  Interface: ComponentType;
}

export interface UpcomingZone extends ZoneInfo {
  status: 'soon';
}

export type Zone = OpenZone | UpcomingZone;
