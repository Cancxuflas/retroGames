import { describe, expect, it } from 'vitest';
import { STEP } from '../src/engine/types';
import { Duel } from '../src/games/duel/duel';
import { type Command, Fighter, NO_COMMAND } from '../src/games/duel/fighter';
import { MOVES } from '../src/games/duel/moves';
import { ROSTER } from '../src/games/duel/roster';
import { context, input, run } from './helpers';

const silent = () => {};
const pair = (gap = 60) =>
  [
    new Fighter(ROSTER[0]!, 400, 1, silent),
    new Fighter(ROSTER[3]!, 400 + gap, -1, silent),
  ] as const;
const command = (partial: Partial<Command>): Command => ({ ...NO_COMMAND, ...partial });

/** Reproduce una lista de órdenes, una por fotograma. */
function feed(fighter: Fighter, foe: Fighter, commands: Command[]) {
  for (const next of commands) {
    fighter.listen(next);
    fighter.update(foe);
  }
}
const hold = (partial: Partial<Command>, frames: number) =>
  Array.from({ length: frames }, () => command(partial));

describe('golpes', () => {
  it('un puño alcanza de cerca y falla de lejos', () => {
    for (const [gap, expected] of [[60, true], [200, false]] as const) {
      const [a, b] = pair(gap);
      a.start('punch');
      let hit = false;
      for (let i = 0; i < 12; i++) {
        a.update(b);
        hit ||= a.reaches(b);
      }
      expect(hit).toBe(expected);
    }
  });

  it.each([
    ['de pie cubre un golpe alto', 'airKick', false, true],
    ['agachado no cubre un golpe alto', 'airKick', true, false],
    ['agachado cubre un barrido', 'sweep', true, true],
    ['de pie no cubre un barrido', 'sweep', false, false],
    ['un agarre no se puede cubrir', 'throw', false, false],
  ] as const)('%s', (_, move, down, blocked) => {
    const [a, b] = pair();
    b.listen(command({ x: 1, down }));
    expect(b.receive(MOVES[move], 10, a.x).blocked).toBe(blocked);
  });

  it('cada golpe de un combo resta menos', () => {
    const [a, b] = pair();
    const damages = [1, 2, 3].map(() => b.receive(MOVES.punch, 10, a.x).damage);
    expect(damages[0]).toBeGreaterThan(damages[1]!);
    expect(damages[1]).toBeGreaterThan(damages[2]!);
  });
});

describe('técnicas', () => {
  it('↓ → + puño lanza un proyectil', () => {
    const [a, b] = pair(300);
    feed(a, b, [
      ...hold({ down: true }, 4),
      ...hold({ down: true, x: 1 }, 4),
      ...hold({ x: 1 }, 2),
      command({ x: 1, tap: 'punch' }),
    ]);
    expect(a.moveId).toBe('shot');
  });

  it('→ ↓ ↘ + puño hace el gancho', () => {
    const [a, b] = pair(300);
    feed(a, b, [
      ...hold({ x: 1 }, 4),
      ...hold({ down: true }, 4),
      ...hold({ down: true, x: 1 }, 2),
      command({ down: true, x: 1, tap: 'punch' }),
    ]);
    expect(a.moveId).toBe('rising');
  });

  it('andar hacia delante y pegar no dispara ninguna técnica', () => {
    const [a, b] = pair(300);
    feed(a, b, [...hold({ x: 1 }, 20), command({ x: 1, tap: 'punch' })]);
    expect(a.moveId).toBe('heavy');
  });

  it('el especial es la súper solo con la barra llena', () => {
    for (const [meter, move] of [[50, 'shot'], [100, 'super']] as const) {
      const [a, b] = pair(300);
      a.meter = meter;
      feed(a, b, [command({ tap: 'special' })]);
      expect(a.moveId).toBe(move);
    }
  });

  it('un puño que conecta se encadena con un especial', () => {
    const [a, b] = pair();
    a.start('punch');
    a.connected = true;
    feed(a, b, [command({ tap: 'special', x: 1 })]);
    expect(a.moveId).toBe('rush');
  });
});

describe('torneo', () => {
  const startFight = () => {
    const duel = new Duel(context());
    run(duel, 0.5);
    duel.update(STEP, input({ tapped: ['action'] }));
    run(duel, 5);
    expect(duel.phase).toBe('fight');
    return duel;
  };

  it('quien se queda sin vida pierde el asalto', () => {
    const duel = startFight();
    duel.fighters[1].health = 0;
    duel.update(STEP, input());
    expect(duel.wins).toEqual([1, 0]);
    expect(duel.phase).toBe('ko');
  });

  it('al agotarse el tiempo gana quien conserva más vida', () => {
    const duel = startFight();
    duel.fighters[0].health = 10;
    duel.timeLeft = 0;
    duel.update(STEP, input());
    expect(duel.wins).toEqual([0, 1]);
  });

  it('perder el combate ofrece continuar', () => {
    const duel = startFight();
    duel.wins = [0, 1];
    duel.fighters[0].health = 0;
    run(duel, 4);
    expect(duel.phase).toBe('continue');
    duel.update(STEP, input({ tapped: ['action'] }));
    expect(duel.phase).toBe('versus');
    expect(duel.wins).toEqual([0, 0]);
  });

  it('el torneo siempre llega a su fin con el piloto automático', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const duel = new Duel(context(seed));
      run(duel, 1500, () => duel.autopilot());
      expect(duel.isOver).toBe(true);
    }
  });
});
