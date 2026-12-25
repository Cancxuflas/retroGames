import { type Game, type GameContext, IDLE_INPUT, type Input, STEP } from '../src/engine/types';

/** Generador con semilla (mulberry32) para que cada prueba sea repetible. */
export function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const context = (seed = 1): GameContext => ({ random: seeded(seed), play: () => {} });

export const input = (partial: Partial<Input> = {}): Input => ({ ...IDLE_INPUT, ...partial });

export function run(game: Game, seconds: number, next: () => Input = () => input()) {
  for (let t = 0; t < seconds && !game.isOver; t += STEP) game.update(STEP, next());
}
