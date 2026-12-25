import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PLUSHES, plushById } from '../src/plushes/kinds';
import { PlushPhysics } from '../src/plushes/physics';
import { aimAt, heightBelow, SCALE, SOLIDS, stepTowards, WALLS } from '../src/zones/bedroom/toys/space';

const saved = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => saved.get(key) ?? null,
  setItem: (key: string, value: string) => void saved.set(key, value),
});
const { loadPlushes, MAX_PLUSHES, placePlushes, PLUSHES_KEY, usePlushes, winPlush } = await import('../src/plushes/store');
const { useAchievements } = await import('../src/achievements/store');

describe('peluches ganados', () => {
  beforeEach(() => {
    saved.clear();
    usePlushes.setState({ plushes: [] });
    useAchievements.setState({ unlocked: [], news: [] });
  });

  it('se guardan con su sitio', () => {
    winPlush('derek');
    winPlush('derek');
    const [first] = usePlushes.getState().plushes;
    placePlushes(new Map([[first!.key, { at: [1, 0.2, -1], turn: [0, 0, 0, 1] }]]));
    const back = loadPlushes();
    expect(back.map(({ kind }) => kind)).toEqual(['derek', 'derek']);
    expect(back[0]!.spot).toEqual({ at: [1, 0.2, -1], turn: [0, 0, 0, 1] });
    expect(back[1]!.spot).toBeNull();
    expect(JSON.parse(saved.get(PLUSHES_KEY)!).version).toBe(1);
  });

  it('aguantan datos rotos', () => {
    saved.set(PLUSHES_KEY, JSON.stringify({ plushes: [null, { kind: 'dragon' }, { kind: 'toro', spot: { at: [1, 'x', 2], turn: [0] } }] }));
    expect(loadPlushes()).toEqual([{ key: 0, kind: 'toro', spot: null }]);
  });

  it('con la habitación llena se va un repetido, nunca uno único', () => {
    winPlush('estrella');
    for (let i = 0; i < MAX_PLUSHES + 3; i++) winPlush('toro');
    winPlush('alien');
    const { plushes } = usePlushes.getState();
    expect(plushes).toHaveLength(MAX_PLUSHES);
    expect(plushes.filter(({ kind }) => kind === 'estrella')).toHaveLength(1);
    expect(plushes.at(-1)!.kind).toBe('alien');
    expect(new Set(plushes.map(({ key }) => key)).size).toBe(MAX_PLUSHES);
  });

  it('el primero y la colección completa tienen logro', () => {
    winPlush('robot');
    expect(useAchievements.getState().unlocked).toEqual(['peluche']);
    for (const { id } of PLUSHES) winPlush(id);
    expect(useAchievements.getState().unlocked).toContain('coleccion');
  });
});

describe('peluches en la habitación', () => {
  const turn = (): [number, number, number, number] => [0, 0, 0, 1];
  const m = (...at: number[]) => at.map((value) => value / SCALE) as [number, number, number];

  it.each([
    ['la cama', m(-2.3, 1.2, -1.2), 0.58],
    ['el banco', m(-0.4, 1, -2.32), 0.51],
    ['el escritorio', m(1.35, 1.2, -2.1), 0.76],
    ['el suelo', m(1.4, 1, 1.6), 0],
  ])('se quedan sobre %s', (_, at, height) => {
    for (const { id } of PLUSHES) {
      const physics = new PlushPhysics({ walls: WALLS, solids: SOLIDS });
      const body = physics.add(plushById(id), at, turn());
      for (let t = 0; t < 4; t += 1 / 60) physics.update(1 / 60);
      const bottom = Math.min(...physics.balls(body).map(([, y, , r]) => y - r)) * SCALE;
      expect(bottom).toBeGreaterThan(height - 0.03);
      expect(bottom).toBeLessThan(height + 0.03);
    }
  });

  it('el cogido va a donde se le lleva y no atraviesa la cama', () => {
    const physics = new PlushPhysics({ walls: WALLS, solids: SOLIDS });
    const body = physics.add(plushById('derek'), m(0.5, 0.3, 1.6), turn());
    physics.held = { body, at: m(1.5, 1, 1.6), turn: turn() };
    for (let t = 0; t < 1.5; t += 1 / 60) physics.update(1 / 60);
    expect(Math.hypot(...body.position.map((value, i) => value - physics.held!.at[i]!))).toBeLessThan(1);
    physics.held.at = m(-2.3, 0.2, -1.2);
    for (let t = 0; t < 2; t += 1 / 60) physics.update(1 / 60);
    const [x, y, z] = body.position.map((value) => value * SCALE) as [number, number, number];
    expect(x > -1.53 || y > 0.58 || z > -0.5).toBe(true);
  });

  it.each([
    ['del suelo a la cama', m(-0.9, 0.2, -1.4), m(-2.2, 0.8, -1.2), 0.58],
    ['del suelo al escritorio', m(0.8, 0.2, -1.3), m(1.35, 0.95, -2.1), 0.76],
    ['de la cama al suelo', m(-2.2, 0.8, -1.2), m(-0.9, 0.2, 0.4), 0],
  ])('la mano lo pasa por encima de los muebles: %s', (_, from, to, height) => {
    const physics = new PlushPhysics({ walls: WALLS, solids: SOLIDS });
    const body = physics.add(plushById('robot'), from, turn());
    physics.held = { body, at: from, turn: turn() };
    for (let t = 0; t < 2; t += 1 / 60) {
      physics.held.at = stepTowards(body.position, to, body.reach);
      physics.update(1 / 60);
    }
    physics.held = null;
    for (let t = 0; t < 2; t += 1 / 60) physics.update(1 / 60);
    const bottom = Math.min(...physics.balls(body).map(([, y, , r]) => y - r)) * SCALE;
    expect(Math.abs(bottom - height)).toBeLessThan(0.05);
  });

  it('Derek los aparta al pasar', () => {
    const at: [number, number, number] = m(-1, 0.2, 1.6);
    const physics = new PlushPhysics({ walls: WALLS, solids: SOLIDS, pusher: { at, radius: 14 } });
    const body = physics.add(plushById('robot'), m(0.1, 0.25, 1.7), turn());
    for (let t = 0; t < 3; t += 1 / 60) {
      at[0] += 40 / 60;
      physics.update(1 / 60);
    }
    expect(Math.hypot(body.position[0] - at[0], body.position[2] - at[2])).toBeGreaterThan(14);
  });

  it('el puntero lo pone encima de lo que señala', () => {
    const [x, y, z] = aimAt(m(-2.2, 3, -1), [0, -1, 0], 10);
    expect(heightBelow(x, y, z) * SCALE).toBeCloseTo(0.58);
    expect(y * SCALE).toBeGreaterThan(0.58);
    // Fuera de la habitación se queda en el borde.
    const outside = aimAt(m(9, 3, 9), [0.7, -0.1, 0.7], 10);
    expect(Math.abs(outside[0])).toBeLessThanOrEqual(WALLS.x);
    expect(Math.abs(outside[2])).toBeLessThanOrEqual(WALLS.z);
  });
});
