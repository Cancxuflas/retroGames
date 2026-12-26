import { CatmullRomCurve3, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { build } from '../src/core/Model';
import { grow, type Point, ribbon } from '../src/core/outline';
import { BASE, GARDENS, ISLE, LAND, POND, TERRACE, WALKS } from '../src/zones/map/layout';

describe('Modelos', () => {
  const outlines = [
    ...[BASE, LAND, ISLE, TERRACE, POND].flatMap((outline) => [outline, grow(outline, 0.32), grow(outline, -0.35)]),
    ...GARDENS.flatMap(({ outline }) => [outline, grow(outline, 0.12)]),
    ...WALKS.flatMap((walk) => {
      const curve = new CatmullRomCurve3(walk.map(([x, y, z]) => new Vector3(x, y, z)));
      const line = curve.getPoints(36).map(({ x, z }): Point => [x, z]);
      return [ribbon(line, 0.95), ribbon(line, 0.66)];
    }),
  ];

  // Una sola orientación nula basta para que la pantalla parpadee en negro.
  it('toda superficie de una losa tiene orientación', () => {
    for (const round of [0, 0.05]) {
      outlines.forEach((outline, i) => {
        const geometry = build((m) => m.slab(outline, 0.2, [0, 0, 0], '#ffffff', undefined, round));
        const normal = geometry.getAttribute('normal');
        let shortest = Infinity;
        for (let v = 0; v < normal.count; v++) {
          shortest = Math.min(shortest, Math.hypot(normal.getX(v), normal.getY(v), normal.getZ(v)));
        }
        expect(shortest, `losa ${i}, canto ${round}`).toBeGreaterThan(0.5);
      });
    }
  });
});
