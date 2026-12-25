import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ROOM } from '../src/zones/bedroom/layout';
import { MODELS } from '../src/zones/bedroom/models';
import { OBJECTS } from '../src/zones/bedroom/objects';
import { useBedroom } from '../src/zones/bedroom/store';

const go = vi.hoisted(() => vi.fn());
vi.mock('../src/core/useNavigation', () => ({ useNavigation: { getState: () => ({ go }) } }));

const object = (id: string) => OBJECTS.find((candidate) => candidate.id === id)!;
const lights = () => {
  const { ceiling, lamp } = useBedroom.getState();
  return { ceiling, lamp };
};

beforeEach(() => useBedroom.setState({ ceiling: false, lamp: false, notice: null }));

describe('Objetos de la habitación', () => {
  it('cada objeto tiene identificador único y modelo', () => {
    const ids = OBJECTS.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.keys(MODELS).sort()).toEqual([...ids].sort());
  });

  it('las señales quedan dentro de la habitación', () => {
    for (const { id, marker: [x, y, z] } of OBJECTS) {
      expect(Math.abs(x), id).toBeLessThanOrEqual(ROOM.width / 2);
      expect(Math.abs(z), id).toBeLessThanOrEqual(ROOM.depth / 2);
      expect(y, id).toBeGreaterThan(0);
      expect(y, id).toBeLessThan(ROOM.height);
    }
  });

  it('la lámpara y el interruptor funcionan por separado', () => {
    object('lampara').use();
    expect(lights()).toEqual({ ceiling: false, lamp: true });
    object('interruptor').use();
    expect(lights()).toEqual({ ceiling: true, lamp: true });
    object('lampara').use();
    expect(lights()).toEqual({ ceiling: true, lamp: false });
  });

  it('el ordenador lleva a su dirección', () => {
    object('ordenador').use();
    expect(go).toHaveBeenCalledWith(['habitacion', 'ordenador']);
  });

  it('cada objeto dice lo que hará al usarlo', () => {
    const { hint, isOn, use } = object('lampara');
    expect([hint(lights()), isOn!(lights())]).toEqual(['Encender', false]);
    use();
    expect([hint(lights()), isOn!(lights())]).toEqual(['Apagar', true]);
  });
});
