import { describe, expect, it } from 'vitest';
import { contains, grow, type Point, ribbon, roundCorners } from '../src/core/outline';
import { BRIDGE, footprint, GARDENS, ISLE, LAND, TERRACE, TERRACE_HEIGHT, WALKS } from '../src/zones/map/layout';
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

  it('ninguna zona usa la dirección del mapa', () => {
    expect(ZONES.map(({ id }) => id)).not.toContain(MAP.id);
  });

  /** Lo que ocupa cada edificio en el suelo, ya girado. */
  const lots = ZONES.map(({ id, place: { at, level, facing, size } }) => ({
    id,
    level,
    outline: footprint(size[0], size[2]).map(
      ([x, z]): Point => [
        at[0] + x * Math.cos(facing) + z * Math.sin(facing),
        at[1] - x * Math.sin(facing) + z * Math.cos(facing),
      ],
    ),
  }));
  const overlap = (a: readonly Point[], b: readonly Point[]) =>
    a.some((point) => contains(b, point)) || b.some((point) => contains(a, point));

  it('cada edificio cabe entero en su suelo: el muelle, la terraza o el islote', () => {
    for (const { id, level, outline } of lots) {
      const ground = level === TERRACE_HEIGHT ? TERRACE : id === 'habitacion' ? ISLE : LAND;
      expect(outline.every((point) => contains(ground, point)), id).toBe(true);
      if (level === 0) expect(overlap(outline, TERRACE), id).toBe(false);
    }
  });

  it('los edificios no se pisan entre sí ni pisan los jardines', () => {
    lots.forEach((a, i) => {
      for (const b of lots.slice(i + 1)) expect(overlap(a.outline, b.outline), `${a.id} y ${b.id}`).toBe(false);
      for (const { y, outline } of GARDENS) if (y === a.level) expect(overlap(a.outline, outline), a.id).toBe(false);
    });
  });

  it('el paseo no se sale del suelo y el puente une el islote con el muelle', () => {
    for (const walk of WALKS) {
      for (const [x, y, z] of walk) {
        const grounds = y === TERRACE_HEIGHT ? [grow(TERRACE, 0.15)] : [LAND, ISLE];
        expect(grounds.some((ground) => contains(ground, [x, z])), `${x}, ${z}`).toBe(true);
      }
    }
    expect(contains(ISLE, BRIDGE.from)).toBe(true);
    expect(contains(LAND, BRIDGE.to)).toBe(true);
  });
});

describe('Contornos', () => {
  const square = roundCorners([[-2, -2], [2, -2], [2, 2], [-2, 2]], 1);

  it('redondea las esquinas sin salirse del polígono', () => {
    for (const [x, z] of square) expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThanOrEqual(2);
    expect(contains(square, [0, 0])).toBe(true);
    expect(contains(square, [1.95, 1.95])).toBe(false);
  });

  it('agranda y encoge igual sea cual sea el sentido del trazo', () => {
    for (const outline of [square, square.toReversed()]) {
      expect(contains(grow(outline, 0.5), [2.3, 0])).toBe(true);
      expect(contains(grow(outline, -0.5), [1.8, 0])).toBe(false);
    }
  });

  it('una franja mide lo que se le pide de ancho', () => {
    const strip = ribbon([[0, 0], [4, 0]], 1);
    expect(contains(strip, [2, 0.45])).toBe(true);
    expect(contains(strip, [2, 0.55])).toBe(false);
  });
});
