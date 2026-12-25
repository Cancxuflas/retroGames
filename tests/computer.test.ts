import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SCREEN, screenRect, screenShot } from '../src/zones/bedroom/computer/screen';
import * as manager from '../src/zones/bedroom/computer/windows';

const AREA = { width: 1000, height: 600 };
const SIZE = { width: 500, height: 300 };
const openAll = (...ids: string[]) =>
  ids.reduce((windows, id) => manager.open(windows, id, SIZE, AREA), manager.EMPTY);
const find = ({ list }: manager.Windows, id: string) => list.find((window) => window.id === id)!;

describe('Ventanas del ordenador', () => {
  it('abrir dos veces un programa no lo duplica: lo trae al frente', () => {
    const windows = manager.open(openAll('a', 'b'), 'a', SIZE, AREA);
    expect(windows.list.map(({ id }) => id)).toEqual(['a', 'b']);
    expect(windows.stack).toEqual(['b', 'a']);
  });

  it('cada ventana nueva deja ver la anterior', () => {
    const windows = openAll('a', 'b');
    expect(find(windows, 'b').x).toBeGreaterThan(find(windows, 'a').x);
    expect(find(windows, 'b').y).toBeGreaterThan(find(windows, 'a').y);
  });

  it('al minimizar o cerrar, la activa pasa a ser la siguiente visible', () => {
    let windows = openAll('a', 'b', 'c');
    windows = manager.minimize(windows, 'c');
    expect(manager.activeId(windows)).toBe('b');
    windows = manager.close(windows, 'b');
    expect(manager.activeId(windows)).toBe('a');
    windows = manager.minimize(windows, 'a');
    expect(manager.activeId(windows)).toBeNull();
    windows = manager.focus(windows, 'c');
    expect(manager.activeId(windows)).toBe('c');
    expect(find(windows, 'c').minimized).toBe(false);
  });

  it('por mucho que se arrastre, siempre queda barra de título a mano', () => {
    for (const [x, y] of [[-9000, -9000], [9000, 9000]] as const) {
      const window = find(manager.move(openAll('a'), 'a', x, y, AREA), 'a');
      expect(window.x + window.width).toBeGreaterThanOrEqual(100);
      expect(window.x).toBeLessThanOrEqual(AREA.width - 100);
      expect(window.y).toBeGreaterThanOrEqual(0);
      expect(window.y).toBeLessThanOrEqual(AREA.height - 40);
    }
  });

  it('al estirar, el borde contrario no se mueve y respeta el tamaño mínimo', () => {
    const windows = openAll('a');
    const start = find(windows, 'a');
    const right = start.x + start.width;
    for (const dx of [-50, 120, 5000]) {
      const window = find(manager.resize(windows, start, { x: -1, y: 0 }, dx, 0, AREA), 'a');
      expect(window.x + window.width).toBe(right);
      expect(window.width).toBeGreaterThanOrEqual(manager.MIN_SIZE.width);
      expect(window.x).toBeGreaterThanOrEqual(0);
    }
    const corner = find(manager.resize(windows, start, { x: 1, y: 1 }, 5000, 5000, AREA), 'a');
    expect(corner.x + corner.width).toBe(AREA.width);
    expect(corner.y + corner.height).toBe(AREA.height);
  });

  it('maximizar y restaurar devuelve la ventana a su sitio', () => {
    const windows = openAll('a');
    const twice = manager.toggleMaximized(manager.toggleMaximized(windows, 'a'), 'a');
    expect(find(manager.toggleMaximized(windows, 'a'), 'a').maximized).toBe(true);
    expect(twice.list).toEqual(windows.list);
  });

  it('si el escritorio encoge, nada se queda fuera', () => {
    const small = { width: 420, height: 300 };
    const windows = manager.refit(manager.move(openAll('a'), 'a', 800, 500, AREA), small);
    const window = find(windows, 'a');
    expect(window.width).toBeLessThanOrEqual(small.width);
    expect(window.x + window.width).toBeLessThanOrEqual(small.width);
    expect(window.y + window.height).toBeLessThanOrEqual(small.height);
  });
});

describe('Pantalla del ordenador', () => {
  it.each([[1280, 720], [1920, 1080], [2560, 1080], [900, 1200], [412, 839], [844, 390]])(
    'a %i×%i el cristal 3D cubre exactamente el hueco del HTML',
    (width, height) => {
      const rect = screenRect({ width, height });
      const { look, distance, fov } = screenShot({ width, height }, 30);
      const pixels = height / (2 * distance * Math.tan((fov * Math.PI) / 360));
      const [x, y] = SCREEN.center;
      const left = width / 2 + (x - SCREEN.width / 2 - look.x) * pixels;
      const top = height / 2 - (y + SCREEN.height / 2 - look.y) * pixels;
      expect(rect.left).toBeGreaterThanOrEqual(0);
      expect(rect.top).toBeGreaterThanOrEqual(0);
      if (rect.framed) {
        expect(left).toBeCloseTo(rect.left, 3);
        expect(top).toBeCloseTo(rect.top, 3);
        expect(SCREEN.width * pixels).toBeCloseTo(rect.width, 3);
      } else {
        expect(left).toBeLessThanOrEqual(0.001);
        expect(top).toBeLessThanOrEqual(0.001);
      }
    },
  );

});

describe('Notas', () => {
  const saved = new Map<string, string>();
  beforeEach(() => {
    saved.clear();
    vi.resetModules();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => void saved.set(key, value),
    });
  });
  const load = () => import('../src/zones/bedroom/computer/notes');

  it('se guardan solas y siguen ahí al volver', async () => {
    const { useNotes, titleOf, NOTES_KEY } = await load();
    useNotes.getState().add();
    useNotes.getState().write('\n  Comprar latas\npara Derek');
    expect(titleOf(useNotes.getState().notes[0]!)).toBe('Comprar latas');
    expect(JSON.parse(saved.get(NOTES_KEY)!).version).toBe(1);
    vi.resetModules();
    const again = await load();
    expect(again.useNotes.getState().notes).toEqual(useNotes.getState().notes);
  });

  it('una nota borrada se recupera en su sitio', async () => {
    const { useNotes } = await load();
    const notes = useNotes.getState;
    for (const text of ['uno', 'dos', 'tres']) {
      notes().add();
      notes().write(text);
    }
    const before = notes().notes;
    notes().select(before[1]!.id);
    notes().remove();
    expect(notes().notes.map(({ text }) => text)).toEqual(['tres', 'uno']);
    notes().restore();
    expect(notes().notes).toEqual(before);
    expect(notes().selected).toBe(before[1]!.id);
  });

  it('descarta datos dañados', async () => {
    const { loadNotes, NOTES_KEY } = await load();
    for (const broken of ['{', '{"notes":3}', '{"notes":[null,{"id":"x"}]}']) {
      saved.set(NOTES_KEY, broken);
      expect(loadNotes()).toEqual([]);
    }
  });
});
