import { describe, expect, it } from 'vitest';
import { STEP } from '../src/engine/types';
import { Brain, type CatSound } from '../src/zones/bedroom/derek/brain';
import { FURNITURE, isClear, leap, PLACES, route } from '../src/zones/bedroom/derek/places';
import { type Activity, approach, poseAt, solve, STAND } from '../src/zones/bedroom/derek/pose';
import { length, sub, type V } from '../src/zones/bedroom/derek/vec';
import { COMPUTER } from '../src/zones/bedroom/layout';
import { seeded } from './helpers';

function wake(seed = 1, calm = false) {
  const sounds: CatSound[] = [];
  const brain = new Brain({ random: seeded(seed), play: (sound) => sounds.push(sound) }, calm);
  return { brain, sounds };
}
const wait = (brain: Brain, seconds: number, each: () => void = () => {}) => {
  for (let t = 0; t < seconds; t += STEP) {
    brain.update(STEP);
    each();
  }
};
/** Deja pasar el tiempo hasta que ocurra algo. */
const waitFor = (brain: Brain, happens: () => boolean) => {
  for (let t = 0; t < 3600 && !happens(); t += STEP) brain.update(STEP);
  expect(happens()).toBe(true);
};
const isInside = ([x, , z]: V, [x0, x1, z0, z1]: readonly number[]) => x > x0! && x < x1! && z > z0! && z < z1!;

describe('Recorridos de Derek', () => {
  it('de cualquier sitio se llega a cualquier otro sin rozar muebles', () => {
    for (const from of PLACES) {
      for (const to of PLACES) {
        if (from === to) continue;
        const path = [from.door, ...route(from.door, to.door)];
        expect(path.at(-1), `${from.id} → ${to.id}`).toBe(to.door);
        for (let i = 1; i < path.length; i++) expect(isClear(path[i - 1]!, path[i]!)).toBe(true);
      }
    }
  });

  it('los saltos pasan por encima del borde del mueble', () => {
    for (const { id, at, door } of PLACES) {
      const footprint = FURNITURE[id];
      if (!footprint) continue;
      const ground: V = [door[0], 0, door[1]];
      for (const [from, to] of [[ground, at], [at, ground]] as const) {
        for (let t = 0; t <= 1; t += 0.02) {
          const p = leap(from, to, t);
          if (isInside(p, footprint)) expect(p[1], `${id} en ${t.toFixed(2)}`).toBeGreaterThan(at[1] - 0.05);
        }
      }
    }
  });

  it('en el escritorio deja libres la pantalla, el teclado y el ratón', () => {
    const { at } = PLACES.find(({ id }) => id === 'escritorio')!;
    const mat = COMPUTER[0] + 0.06 - 0.5;
    expect(at[0] + 0.25).toBeLessThan(mat);
  });
});

describe('Comportamiento de Derek', () => {
  it('con la misma semilla hace siempre lo mismo', () => {
    const [a, b] = [wake(7).brain, wake(7).brain];
    wait(a, 200);
    wait(b, 200);
    expect([a.activity, a.position, a.yaw]).toEqual([b.activity, b.position, b.yaw]);
  });

  it('en una hora lo hace todo, visita todos los sitios y nunca atraviesa un mueble', () => {
    const { brain } = wake(3);
    const seen = new Set<Activity>();
    const visited = new Set<string>();
    let last: V = [...brain.position];
    let farthest = 0;
    let crossed = '';
    wait(brain, 3600, () => {
      seen.add(brain.activity);
      if (brain.activity === 'sit') visited.add(brain.place.id);
      farthest = Math.max(farthest, length(sub(brain.position, last)));
      last = [...brain.position];
      if (brain.activity !== 'walk') return;
      for (const [name, box] of Object.entries(FURNITURE)) if (isInside(brain.position, box)) crossed = name;
    });
    expect(crossed).toBe('');
    // Sin teletransportes: como mucho, lo que avanza en un salto.
    expect(farthest).toBeLessThan(0.08);
    expect([...visited].sort()).toEqual(PLACES.map(({ id }) => id).sort());
    for (const activity of ['sit', 'loaf', 'sleep', 'groom', 'stretch', 'window', 'walk', 'jump'] as const) {
      expect(seen, activity).toContain(activity);
    }
  });

  it('al acariciarlo ronronea y entrecierra los ojos', () => {
    const { brain, sounds } = wake();
    expect(brain.pet()).toBe('purrs');
    expect(sounds).toContain('purr');
    expect(brain.eyes).toBeLessThan(0.5);
    wait(brain, 4);
    expect(brain.eyes).toBeGreaterThan(0.5);
  });

  it('si se insiste demasiado maúlla y se marcha', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const { brain, sounds } = wake(seed);
      const home = brain.place;
      let pets = 1;
      while (brain.pet() === 'purrs') pets++;
      expect(pets).toBeGreaterThanOrEqual(3);
      expect(pets).toBeLessThanOrEqual(6);
      expect(sounds.at(-1)).toBe('meow');
      wait(brain, 1);
      expect(brain.activity).toBe('walk');
      expect(brain.place).not.toBe(home);
    }
  });

  it('una caricia de paso lo detiene, y luego sigue su camino', () => {
    const { brain } = wake(2);
    waitFor(brain, () => brain.activity === 'walk');
    if (brain.pet() !== 'purrs') throw new Error('debería dejarse');
    const stopped: V = [...brain.position];
    wait(brain, 1);
    expect(brain.position).toEqual(stopped);
    expect(brain.activity).toBe('stand');
    wait(brain, 3);
    expect(brain.position).not.toEqual(stopped);
  });

  it('encender la luz lo despierta', () => {
    const { brain } = wake(5);
    waitFor(brain, () => brain.activity === 'sleep');
    expect(brain.eyes).toBe(0);
    brain.dazzle();
    expect(brain.eyes).toBe(1);
    expect(brain.activity).toBe('loaf');
  });

  it('con movimiento reducido no se mueve del sitio, aunque se deja acariciar', () => {
    const { brain } = wake(4, true);
    const home: V = [...brain.position];
    wait(brain, 600, () => expect(['sit', 'loaf']).toContain(brain.activity));
    const answers = new Set(Array.from({ length: 10 }, () => brain.pet()));
    expect([...answers].sort()).toEqual(['purrs', 'tires']);
    wait(brain, 30);
    expect(brain.position).toEqual(home);
  });
});

describe('Cuerpo de Derek', () => {
  const activities: Activity[] = ['sit', 'loaf', 'sleep', 'groom', 'stretch', 'window', 'stand', 'walk', 'crouch', 'jump'];

  it('ninguna postura produce huesos imposibles ni se hunde en el suelo', () => {
    const pose = structuredClone(STAND);
    for (const activity of activities) {
      for (let clock = 0; clock < 6; clock += 0.1) {
        approach(pose, poseAt({ activity, clock, gait: clock * 1.7, petted: clock > 4 }), 0.2);
        for (const { from, to, right } of solve(pose)) {
          expect([...from, ...to, ...right].every(Number.isFinite), activity).toBe(true);
          expect(Math.min(from[1], to[1]), activity).toBeGreaterThan(-0.01);
          expect(length(sub(to, from)), activity).toBeGreaterThan(0.005);
        }
      }
    }
  });
});
