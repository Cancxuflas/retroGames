import {
  type Button,
  type Game,
  type GameContext,
  LANDSCAPE,
  PORTRAIT,
  type ScreenSize,
} from '../engine/types';
import { Breaker } from './breaker';
import { Duel } from './duel/duel';
import { Muncher } from './muncher';
import { Racer } from './racer/racer';
import { Serpent } from './serpent';
import { Swarm } from './swarm';

export type GameId = 'duel' | 'racer' | 'muncher' | 'serpent' | 'breaker' | 'swarm';

export interface GameInfo {
  id: GameId;
  title: string;
  goal: string;
  controls: string;
  /** Color principal y de contraste del mueble. */
  color: string;
  accent: string;
  /** Los mandos táctiles muestran solo lo que el juego usa. */
  touch: { vertical: boolean; buttons: readonly { control: Button; label: string }[] };
  screen: ScreenSize;
  /** Golpes o técnicas que conviene tener a la vista. */
  moves?: readonly (readonly [name: string, keys: string])[];
  /** Pasos que se adelanta la demostración antes de mostrarla. */
  warmup?: number;
  create: (ctx: GameContext) => Game;
}

/** Para añadir un juego: implementa `Game`, regístralo aquí y dale sitio en room/layout.ts. */
export const GAMES: readonly GameInfo[] = [
  {
    id: 'duel',
    title: 'Duelo Neón',
    goal: 'Elige luchador y gana a todos tus rivales al mejor de tres asaltos.',
    controls: 'Flechas o WASD para moverte, J puño, K patada, L especial. Atrás para cubrirte',
    color: '#ff3b30',
    accent: '#ffd84d',
    touch: {
      vertical: true,
      buttons: [
        { control: 'action', label: 'Puño' },
        { control: 'alt', label: 'Patada' },
        { control: 'special', label: 'Especial' },
      ],
    },
    screen: LANDSCAPE,
    moves: [
      ['Proyectil', '↓ → + J'],
      ['Gancho', '→ ↓ ↘ + J'],
      ['Embestida', '↓ → + K'],
      ['Agarre', '→ + J muy cerca'],
      ['Barrido', '↓ + K'],
      ['Atajos', 'L, → + L, ↓ + L'],
      ['Súper', 'L con la barra llena'],
    ],
    warmup: 520,
    create: (ctx) => new Duel(ctx),
  },
  {
    id: 'racer',
    title: 'Ruta Neón',
    goal: 'Cruza cinco paisajes antes de que se acabe el tiempo y adelanta a tus siete rivales.',
    controls: 'Izquierda y derecha para girar, abajo o K para frenar, espacio o J para el turbo. El coche acelera solo',
    color: '#2f8bff',
    accent: '#ff7be5',
    touch: {
      vertical: false,
      buttons: [
        { control: 'alt', label: 'Freno' },
        { control: 'action', label: 'Turbo' },
      ],
    },
    screen: LANDSCAPE,
    moves: [
      ['Derrape', 'Gira y frena a la vez'],
      ['Rebufo', 'Pégate detrás de un coche'],
      ['Por los pelos', 'Adelanta rozando'],
    ],
    warmup: 700,
    create: (ctx) => new Racer(ctx),
  },
  {
    id: 'muncher',
    title: 'Tragapilas',
    goal: 'Cómete todos los puntos del laberinto. Con una pila grande puedes cazar a los robots.',
    controls: 'Flechas o WASD para moverte',
    color: '#ff8a1f',
    accent: '#ffd23f',
    touch: { vertical: true, buttons: [] },
    screen: PORTRAIT,
    create: (ctx) => new Muncher(ctx),
  },
  {
    id: 'serpent',
    title: 'Culebrón',
    goal: 'Come sin chocar con las paredes ni contigo. El cubo dorado da más puntos, pero desaparece.',
    controls: 'Flechas o WASD para girar',
    color: '#2dff8f',
    accent: '#ff4d8d',
    touch: { vertical: true, buttons: [] },
    screen: PORTRAIT,
    create: (ctx) => new Serpent(ctx),
  },
  {
    id: 'breaker',
    title: 'Rompemuros',
    goal: 'Rompe todos los ladrillos sin perder la bola. Recoge las cápsulas que caen.',
    controls: 'Izquierda y derecha para mover la pala, espacio para sacar',
    color: '#ff3d81',
    accent: '#3dd5ff',
    touch: { vertical: false, buttons: [{ control: 'action', label: 'Sacar' }] },
    screen: PORTRAIT,
    create: (ctx) => new Breaker(ctx),
  },
  {
    id: 'swarm',
    title: 'Enjambre',
    goal: 'Acaba con cada oleada. Los que bajan en picado valen más puntos.',
    controls: 'Izquierda y derecha para moverte, espacio para disparar',
    color: '#a04dff',
    accent: '#4de8ff',
    touch: { vertical: false, buttons: [{ control: 'action', label: 'Fuego' }] },
    screen: PORTRAIT,
    create: (ctx) => new Swarm(ctx),
  },
];

export const gameById = (id: GameId): GameInfo => GAMES.find((game) => game.id === id)!;
