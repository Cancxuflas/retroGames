import { type RefObject, useEffect, useRef } from 'react';
import { playSound } from '../engine/audio';
import type { Controls } from '../engine/controls';
import { type Game, STEP } from '../engine/types';
import type { GameInfo } from '../games/registry';

const newGame = (info: GameInfo) => info.create({ random: Math.random, play: playSound });

/** Bucle de paso fijo que simula y dibuja la partida mientras `running` sea true. */
export function useGameLoop(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  info: GameInfo,
  controls: Controls,
  running: boolean,
  onOver: (game: Game) => void,
) {
  const gameRef = useRef<Game | null>(null);
  gameRef.current ??= newGame(info);
  const onOverRef = useRef(onOver);
  onOverRef.current = onOver;

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const paint = () => {
      const { width, height } = info.screen;
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      gameRef.current!.draw(ctx);
    };
    // El canvas se dibuja a la resolución real de la pantalla para que se vea nítido.
    const observer = new ResizeObserver(() => {
      const ratio = Math.min(devicePixelRatio, 2);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      paint();
    });
    observer.observe(canvas);

    let frame = 0;
    let last = performance.now();
    let pending = 0;
    let sinceOver = 0;
    const tick = (now: number) => {
      const elapsed = Math.min(0.1, (now - last) / 1000);
      last = now;
      pending += elapsed;
      const game = gameRef.current!;
      while (pending >= STEP) {
        game.update(STEP, controls.sample());
        pending -= STEP;
      }
      paint();
      // Un instante para ver la explosión final antes del resultado.
      if (game.isOver && (sinceOver += elapsed) > 0.9) {
        onOverRef.current(game);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    if (running) frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [canvasRef, info, controls, running]);

  return {
    restart: () => {
      controls.reset();
      gameRef.current = newGame(info);
    },
    score: () => gameRef.current?.score ?? 0,
  };
}
