import { expect, it } from 'vitest';
import { Controls } from '../src/engine/controls';

it('una pulsación breve llega a un único paso', () => {
  const controls = new Controls();
  controls.keyDown('ArrowLeft');
  controls.keyDown('Space');
  controls.release('ArrowLeft');
  controls.release('Space');
  expect(controls.sample()).toMatchObject({ pressed: 'left', action: true, left: false });
  expect(controls.sample()).toMatchObject({ pressed: null, action: false });
});

it('ignora las teclas ajenas al juego', () => {
  expect(new Controls().keyDown('Tab')).toBe(false);
});

it('soltar una tecla no suelta otra con la misma función', () => {
  const controls = new Controls();
  controls.keyDown('ArrowLeft');
  controls.keyDown('KeyA');
  controls.release('KeyA');
  expect(controls.sample().left).toBe(true);
});
