import { describe, expect, it } from 'vitest';
import { STEP } from '../src/engine/types';
import { MAX_SPEED, Racer } from '../src/games/racer/racer';
import { buildTrack, FINISH, SEGMENT } from '../src/games/racer/track';
import { context, input, run } from './helpers';

/** Carrera ya empezada y sin nadie más en la pista. */
function alone() {
  const race = new Racer(context());
  run(race, 3.1);
  race.cars = [];
  return race;
}
const straight = (race: Racer) => race.track.forEach((segment) => (segment.curve = 0));

describe('Ruta Neón', () => {
  it('el circuito es siempre el mismo y no tiene escalones', () => {
    const track = buildTrack();
    expect(track).toEqual(buildTrack());
    expect(track.length).toBeGreaterThan(FINISH + 200);
    for (let i = 1; i < track.length; i++) expect(track[i]!.y0).toBe(track[i - 1]!.y1);
  });

  it('nadie se mueve durante la cuenta atrás', () => {
    const race = new Racer(context());
    run(race, 2.5);
    expect(race.z).toBe(0);
  });

  it('salirse de la carretera frena el coche', () => {
    const race = alone();
    straight(race);
    race.speed = MAX_SPEED;
    race.x = 1.3;
    run(race, 0.5);
    expect(race.speed).toBeLessThan(MAX_SPEED * 0.75);
  });

  it('chocar por detrás hace perder velocidad', () => {
    const race = alone();
    straight(race);
    race.speed = MAX_SPEED;
    race.cars = [
      { kind: 'truck', color: 0, z: race.z + SEGMENT * 9, x: 0, lane: 0, speed: 4000, pace: 0.33 },
    ];
    race.x = 0;
    run(race, 0.4);
    expect(race.speed).toBeLessThan(MAX_SPEED * 0.5);
  });

  it('el turbo supera la velocidad máxima y se gasta', () => {
    const race = alone();
    straight(race);
    race.speed = MAX_SPEED;
    race.turbo = 1;
    run(race, 1, () => input({ action: true }));
    expect(race.speed).toBeGreaterThan(MAX_SPEED);
    expect(race.turbo).toBeLessThan(0.8);
  });

  it('girar y frenar a la vez derrapa y carga el turbo', () => {
    const race = alone();
    straight(race);
    race.speed = MAX_SPEED;
    race.turbo = 0;
    race.x = -0.8;
    race.update(STEP, input({ right: true, down: true }));
    expect(race.drift).toBe(1);
    run(race, 0.4, () => input({ right: true }));
    expect(race.turbo).toBeGreaterThan(0.05);
  });

  it('sin tiempo se acaba la carrera', () => {
    const race = alone();
    race.timeLeft = 0.01;
    run(race, 4);
    expect(race.isOver).toBe(true);
    expect(race.ending).toBeNull();
  });

  it('se puede llegar a la meta', () => {
    for (let seed = 1; seed <= 3; seed++) {
      const race = new Racer(context(seed));
      run(race, 400, () => race.autopilot());
      expect(race.ending).not.toBeNull();
    }
  });
});
