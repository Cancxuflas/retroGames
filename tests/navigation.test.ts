import { describe, expect, it } from 'vitest';
import { createNavigation, type NavigationHost, parseHash, toHash } from '../src/core/navigation';

/** Historial de mentira con el mismo comportamiento que el del navegador. */
function browser(start = '') {
  const entries = [{ hash: start, state: null as unknown }];
  let at = 0;
  let notify = () => {};
  const goTo = (index: number) => {
    if (!entries[index]) throw new Error('Se ha salido de la web');
    at = index;
    notify();
  };
  const host: NavigationHost = {
    location: { get hash() { return entries[at]!.hash; } },
    history: {
      get state() { return entries[at]!.state; },
      pushState: (state, _, url) => {
        entries.splice(at + 1, Infinity, { hash: String(url), state });
        at++;
      },
      replaceState: (state, _, url) => void (entries[at] = { hash: String(url), state }),
      back: () => goTo(at - 1),
    },
    addEventListener: (_, listener) => (notify = listener),
  };
  return { host, entries, back: () => goTo(at - 1), forward: () => goTo(at + 1), hash: () => entries[at]!.hash };
}

describe('Direcciones', () => {
  it('lee y escribe la misma ruta', () => {
    expect(parseHash('')).toEqual([]);
    expect(parseHash('#/')).toEqual([]);
    expect(parseHash('#/extra-life/pinball')).toEqual(['extra-life', 'pinball']);
    expect(parseHash(toHash(['a b', 'ñ/x']))).toEqual(['a b', 'ñ/x']);
    expect(parseHash('#/%E0%A4%A')).toEqual(['%E0%A4%A']);
  });

  it('abre directamente la dirección con la que se carga la página', () => {
    const nav = createNavigation(browser('#/extra-life/duel').host);
    expect(nav.getState().path).toEqual(['extra-life', 'duel']);
  });

  it('Atrás y Adelante recorren lo visitado', () => {
    const web = browser('#/extra-life');
    const nav = createNavigation(web.host);
    nav.getState().go(['extra-life', 'duel']);
    web.back();
    expect(nav.getState().path).toEqual(['extra-life']);
    web.forward();
    expect(nav.getState().path).toEqual(['extra-life', 'duel']);
  });

  it('volver a la sala no alarga el historial', () => {
    const web = browser('#/extra-life');
    const nav = createNavigation(web.host);
    for (let i = 0; i < 3; i++) {
      nav.getState().go(['extra-life', 'duel']);
      nav.getState().up();
    }
    expect(web.hash()).toBe('#/extra-life');
    expect(web.entries).toHaveLength(2);
  });

  it('subir desde un enlace directo no saca de la web', () => {
    const web = browser('#/extra-life/duel');
    const nav = createNavigation(web.host);
    nav.getState().up();
    expect(web.hash()).toBe('#/extra-life');
    expect(web.entries).toHaveLength(1);
    nav.getState().up();
    nav.getState().up();
    expect(nav.getState().path).toEqual([]);
  });

  it('dos pulsaciones seguidas suben un solo nivel', () => {
    const web = browser('#/');
    const nav = createNavigation(web.host);
    nav.getState().go(['extra-life']);
    nav.getState().go(['extra-life', 'duel']);
    // El navegador tarda un instante en avisar de que ha retrocedido.
    const { back } = web.host.history;
    let pending = 0;
    web.host.history.back = () => void pending++;
    nav.getState().up();
    nav.getState().up();
    expect(pending).toBe(1);
    back();
    expect(nav.getState().path).toEqual(['extra-life']);
  });

  it('sigue navegando si el navegador bloquea el historial', () => {
    const web = browser('');
    web.host.history.pushState = web.host.history.replaceState = () => {
      throw new Error('SecurityError');
    };
    const nav = createNavigation(web.host);
    nav.getState().go(['extra-life', 'duel']);
    expect(nav.getState().path).toEqual(['extra-life', 'duel']);
    nav.getState().up();
    expect(nav.getState().path).toEqual(['extra-life']);
  });
});
