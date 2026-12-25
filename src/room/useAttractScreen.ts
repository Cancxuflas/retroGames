import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { type Game, STEP } from '../engine/types';
import type { GameInfo } from '../games/registry';
import { useArcade } from '../store';

const SCALE = 0.5;
const FRAME = 1 / 20;

/** Pantalla viva: la máquina juega sola con la misma lógica que usa el jugador. */
export function useAttractScreen(info: GameInfo | null, offset: number) {
  const screen = useMemo(() => {
    if (!info) return null;
    const canvas = document.createElement('canvas');
    canvas.width = info.screen.width * SCALE;
    canvas.height = info.screen.height * SCALE;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(SCALE, SCALE);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    const start = () => info.create({ random: Math.random, play: () => {} });
    const game: Game = start();
    // Se adelanta un poco para que la sala no arranque con partidas vacías.
    for (let i = 0; i < (info.warmup ?? 240) && !game.isOver; i++) game.update(STEP, game.autopilot());
    game.draw(ctx);
    return { ctx, texture, start, game, overTime: 0 };
  }, [info]);

  useEffect(() => () => screen?.texture.dispose(), [screen]);

  // El desfase reparte los redibujados entre fotogramas distintos.
  const clock = useRef(offset);
  useFrame((_, delta) => {
    if (!screen || useArcade.getState().view === 'play') return;
    clock.current += Math.min(delta, 0.1);
    if (clock.current < FRAME) return;
    const steps = Math.min(6, Math.floor(clock.current / STEP));
    clock.current = 0;
    for (let i = 0; i < steps; i++) screen.game.update(STEP, screen.game.autopilot());
    if (screen.game.isOver && (screen.overTime += FRAME) > 1.5) {
      screen.game = screen.start();
      screen.overTime = 0;
    }
    screen.game.draw(screen.ctx);
    screen.texture.needsUpdate = true;
  });

  return screen?.texture ?? null;
}
