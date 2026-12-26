import { describe, expect, it } from 'vitest';
import { FLOOR } from '../src/zones/map/layout';
import { MAP, openZone, ZONES } from '../src/zones/registry';

describe('Registro de zonas', () => {
  it('cada zona tiene un identificador único que vale como dirección', () => {
    const ids = ZONES.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('todas se presentan con nombre y descripción', () => {
    for (const { title, description } of ZONES) expect(title && description).toBeTruthy();
  });

  it('solo se abren las zonas disponibles', () => {
    for (const zone of ZONES) expect(openZone(zone.id)).toBe(zone.status === 'open' ? zone : null);
    expect(openZone('no-existe')).toBeNull();
    expect(openZone(undefined)).toBeNull();
  });

  it('el nombre antiguo de una zona sigue abriéndola', () => {
    expect(openZone('sala-neon')?.id).toBe('extra-life');
  });

  it('ninguna zona usa la dirección del mapa', () => {
    expect(ZONES.map(({ id }) => id)).not.toContain(MAP.id);
  });

  /** Rectángulo que ocupa cada edificio en el suelo. */
  const lots = ZONES.map(({ id, place: { at, facing, size } }) => {
    const [width, , depth] = size;
    const turned = Math.abs(Math.sin(facing)) > 0.5;
    const x = (turned ? depth : width) / 2;
    const z = (turned ? width : depth) / 2;
    return { id, left: at[0] - x, right: at[0] + x, back: at[1] - z, front: at[1] + z };
  });

  it('los edificios caben en el centro comercial', () => {
    for (const lot of lots) {
      expect(lot.left, lot.id).toBeGreaterThanOrEqual(-FLOOR.width / 2);
      expect(lot.right, lot.id).toBeLessThanOrEqual(FLOOR.width / 2);
      expect(lot.back, lot.id).toBeGreaterThanOrEqual(-FLOOR.depth / 2);
      expect(lot.front, lot.id).toBeLessThanOrEqual(FLOOR.depth / 2);
    }
  });

  it('los edificios no se pisan entre sí', () => {
    lots.forEach((a, i) => {
      for (const b of lots.slice(i + 1)) {
        const apart = a.right <= b.left || b.right <= a.left || a.front <= b.back || b.front <= a.back;
        expect(apart, `${a.id} y ${b.id}`).toBe(true);
      }
    });
  });
});
