import { describe, expect, it } from 'vitest';
import type { PlushId } from '../src/plushes/kinds';
import { Claw, TRIES, TRY_SECONDS } from '../src/games/claw/claw';
import { BOX, HOME, REACH } from '../src/games/claw/machine';
import { context, input, run } from './helpers';

describe('La Zarpa', () => {
  it('los peluches se quedan dentro de la urna y acaban quietos', () => {
    for (const seed of [1, 2, 3]) {
      const game = new Claw(context(seed));
      expect(game.bodies.length).toBeGreaterThan(12);
      run(game, 6);
      for (const { position: [x, y, z] } of game.bodies) {
        expect(Math.abs(x)).toBeLessThan(BOX.x);
        expect(Math.abs(z)).toBeLessThan(BOX.z);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(BOX.height);
      }
      expect(game.physics.isStill(12)).toBe(true);
    }
  });

  it('el carro no pasa de los topes y la pinza se balancea al frenar', () => {
    const game = new Claw(context());
    run(game, 4, () => input({ right: true, up: true }));
    expect(game.trolley.x).toBeCloseTo(REACH.x);
    expect(game.trolley.z).toBeCloseTo(-REACH.z);
    expect(Math.abs(game.swing.x) + Math.abs(game.swing.z)).toBeGreaterThan(0.05);
  });

  it('soltarla gasta un intento y vuelve a dar tiempo', () => {
    const game = new Claw(context());
    run(game, 0.5);
    game.update(1 / 60, input({ tapped: ['action'] }));
    expect(game.phase).toBe('fall');
    expect(game.tries).toBe(TRIES - 1);
    run(game, 0.6);
    expect(game.pincer.y).toBeLessThan(HOME - 5);
    run(game, 12, () => (game.phase === 'aim' ? input() : input({ left: true })));
    expect(game.pincer.y).toBe(HOME);
    expect(game.phase).toBe('aim');
  });

  it('una segunda pulsación detiene la bajada', () => {
    const game = new Claw(context());
    run(game, 0.5);
    game.update(1 / 60, input({ tapped: ['action'] }));
    run(game, 0.5);
    game.update(1 / 60, input({ tapped: ['action'] }));
    expect(game.phase).toBe('close');
  });

  it('si se acaba el tiempo, cae sola', () => {
    const game = new Claw(context());
    run(game, TRY_SECONDS + 0.1);
    expect(game.phase).toBe('fall');
  });

  it('avisa de cada premio y termina tras cinco intentos', () => {
    const won: PlushId[] = [];
    const game = new Claw({ ...context(3), prize: (id) => won.push(id) });
    const before = game.bodies.length;
    run(game, 150, () => game.autopilot());
    expect(game.isOver).toBe(true);
    expect(game.tries).toBe(0);
    expect(won.length).toBeGreaterThan(0);
    expect(game.prizes).toEqual(won);
    expect(game.bodies.length).toBe(before - won.length);
    expect(game.ending).toContain('peluche');
  });

  it('ni siempre toca ni nunca: apuntando bien sale premio más o menos la mitad de las veces', () => {
    let prizes = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const game = new Claw(context(seed));
      run(game, 150, () => game.autopilot());
      prizes += game.prizes.length;
    }
    expect(prizes / (6 * TRIES)).toBeGreaterThan(0.25);
    expect(prizes / (6 * TRIES)).toBeLessThan(0.75);
  }, 30_000);
});
