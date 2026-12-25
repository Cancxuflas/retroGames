import type { Game, GameContext } from '../engine/types';
import { Breaker } from './breaker';
import { Muncher } from './muncher';
import { Serpent } from './serpent';
import { Swarm } from './swarm';

export type GameId = 'muncher' | 'serpent' | 'breaker' | 'swarm';

export interface GameInfo {
  id: GameId;
  title: string;
  goal: string;
  controls: string;
  /** Color principal y de contraste del mueble. */
  color: string;
  accent: string;
  /** Los mandos táctiles muestran solo lo que el juego usa. */
  touch: { vertical: boolean; action: string | null };
  create: (ctx: GameContext) => Game;
}

/** Para añadir un juego: implementa `Game`, regístralo aquí y dale sitio en room/layout.ts. */
export const GAMES: readonly GameInfo[] = [
  {
    id: 'muncher',
    title: 'Tragapilas',
    goal: 'Cómete todos los puntos del laberinto. Con una pila grande puedes cazar a los robots.',
    controls: 'Flechas o WASD para moverte',
    color: '#ff8a1f',
    accent: '#ffd23f',
    touch: { vertical: true, action: null },
    create: (ctx) => new Muncher(ctx),
  },
  {
    id: 'serpent',
    title: 'Culebrón',
    goal: 'Come sin chocar con las paredes ni contigo. El cubo dorado da más puntos, pero desaparece.',
    controls: 'Flechas o WASD para girar',
    color: '#2dff8f',
    accent: '#ff4d8d',
    touch: { vertical: true, action: null },
    create: (ctx) => new Serpent(ctx),
  },
  {
    id: 'breaker',
    title: 'Rompemuros',
    goal: 'Rompe todos los ladrillos sin perder la bola. Recoge las cápsulas que caen.',
    controls: 'Izquierda y derecha para mover la pala, espacio para sacar',
    color: '#ff3d81',
    accent: '#3dd5ff',
    touch: { vertical: false, action: 'Sacar' },
    create: (ctx) => new Breaker(ctx),
  },
  {
    id: 'swarm',
    title: 'Enjambre',
    goal: 'Acaba con cada oleada. Los que bajan en picado valen más puntos.',
    controls: 'Izquierda y derecha para moverte, espacio para disparar',
    color: '#a04dff',
    accent: '#4de8ff',
    touch: { vertical: false, action: 'Fuego' },
    create: (ctx) => new Swarm(ctx),
  },
];

export const gameById = (id: GameId): GameInfo => GAMES.find((game) => game.id === id)!;
