import type { ComponentType } from 'react';

/** Lo que se monta al estar en un sitio: su escena y su interfaz. */
export interface ZoneModule {
  /** Aparece en la dirección: no debe cambiar una vez publicada. */
  id: string;
  title: string;
  /** Mensaje mientras se prepara. */
  loading: string;
  /** Contenido del Canvas 3D. Va aparte para que la interfaz funcione aunque falle. */
  Scene: ComponentType;
  /** Interfaz en HTML sobre la escena. */
  Interface: ComponentType;
}

export interface BuildingProps {
  /** Las zonas sin abrir tienen las luces apagadas. */
  open: boolean;
}

/** Parcela del mapa. En metros, con el centro de la plaza en el origen. */
export interface Place {
  at: readonly [x: number, z: number];
  /** Altura del suelo sobre el que está. */
  level: number;
  /** Giro de la fachada; 0 mira hacia +z. */
  facing: number;
  /** Ancho de la fachada, alto y fondo. */
  size: readonly [width: number, height: number, depth: number];
  color: string;
  /** Edificio, con la fachada hacia +z y el suelo en y = 0. */
  Building: ComponentType<BuildingProps>;
}

interface Placed {
  description: string;
  place: Place;
}

export interface OpenZone extends ZoneModule, Placed {
  status: 'open';
  /** Adelanta la descarga mientras la cámara viaja hacia ella. */
  preload: () => Promise<unknown>;
}

export interface UpcomingZone extends Placed {
  status: 'soon';
  id: string;
  title: string;
}

export type Zone = OpenZone | UpcomingZone;
