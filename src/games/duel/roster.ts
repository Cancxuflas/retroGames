export type HeadStyle = 'bob' | 'mask' | 'hood' | 'mohawk' | 'robot';

export interface Character {
  name: string;
  motto: string;
  head: HeadStyle;
  skin: string;
  hair: string;
  top: string;
  trousers: string;
  glove: string;
  /** Color de su energía: proyectil, estelas y destellos. */
  energy: string;
  scale: number;
  health: number;
  power: number;
  speed: number;
  stage: Stage;
}

export interface Stage {
  name: string;
  sky: readonly [string, string, string];
  glow: string;
  signs: readonly string[];
  floor: string;
}

/** Los cuatro primeros se pueden elegir; el último es el jefe final. */
export const ROSTER: readonly Character[] = [
  {
    name: 'Vera Volt',
    motto: 'Equilibrada',
    head: 'bob',
    skin: '#e8a57c',
    hair: '#20e3ff',
    top: '#1f5fff',
    trousers: '#1b2350',
    glove: '#ffe14d',
    energy: '#4df0ff',
    scale: 1.06,
    health: 100,
    power: 1,
    speed: 3,
    stage: {
      name: 'Azotea',
      sky: ['#0a0838', '#4a1f8f', '#ff5fa8'],
      glow: '#4df0ff',
      signs: ['Volt', 'Ramen', '24 h'],
      floor: '#251a52',
    },
  },
  {
    name: 'Gran Toro',
    motto: 'Fuerte y lento',
    head: 'mask',
    skin: '#b9713f',
    hair: '#ff8a1f',
    top: '#b9713f',
    trousers: '#e0461f',
    glove: '#ffd23f',
    energy: '#ff9a2e',
    scale: 1.22,
    health: 122,
    power: 1.2,
    speed: 2.1,
    stage: {
      name: 'Mercado',
      sky: ['#1c0626', '#7a1a3c', '#ff8a3d'],
      glow: '#ff9a2e',
      signs: ['Tacos', 'Lucha', 'Bar'],
      floor: '#3a1830',
    },
  },
  {
    name: 'Nix',
    motto: 'Rápida y frágil',
    head: 'hood',
    skin: '#d9b8a8',
    hair: '#5a2fb8',
    top: '#3b2278',
    trousers: '#241650',
    glove: '#c58bff',
    energy: '#c06bff',
    scale: 1.02,
    health: 88,
    power: 0.92,
    speed: 3.7,
    stage: {
      name: 'Callejón',
      sky: ['#050418', '#1c1760', '#6d3bd1'],
      glow: '#c06bff',
      signs: ['Noche', 'Club', 'Té'],
      floor: '#1c1545',
    },
  },
  {
    name: 'Brasa',
    motto: 'Agresivo',
    head: 'mohawk',
    skin: '#8a5233',
    hair: '#ff3d2e',
    top: '#2a2430',
    trousers: '#8f1d2c',
    glove: '#ff6a3d',
    energy: '#ff5a2e',
    scale: 1.1,
    health: 98,
    power: 1.08,
    speed: 2.8,
    stage: {
      name: 'Fundición',
      sky: ['#14040c', '#5a0f1c', '#ff5a2e'],
      glow: '#ff5a2e',
      signs: ['Forja', 'Peligro', 'Turno 3'],
      floor: '#34131c',
    },
  },
  {
    name: 'Cromo',
    motto: 'Jefe final',
    head: 'robot',
    skin: '#aebbd0',
    hair: '#5dff9b',
    top: '#7e8ca6',
    trousers: '#3b4660',
    glove: '#dfe8f7',
    energy: '#5dff9b',
    scale: 1.16,
    health: 112,
    power: 1.12,
    speed: 2.9,
    stage: {
      name: 'Núcleo',
      sky: ['#020f12', '#07403c', '#2dffb0'],
      glow: '#5dff9b',
      signs: ['Núcleo', 'Acceso', 'Nivel 0'],
      floor: '#0f2f33',
    },
  },
];

export const PLAYABLE = ROSTER.length - 1;
