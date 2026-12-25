import { type RefObject, useEffect, useRef } from 'react';
import { playSound } from '../../../engine/audio';
import type { Controls } from '../../../engine/controls';
import { live } from '../../../engine/live';
import { type Game, STEP } from '../../../engine/types';
import type { GameInfo } from '../../../games/registry';
import { winPlush } from '../../../plushes/store';

const newGame = (info: GameInfo) => info.create({ random: Math.random, play: playSound, prize: winPlush });

/** Bucle de paso fijo que simula y dibuja la partida mientras `running` sea true. */
export function useGameLoop(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  info: GameInfo,
  controls: Controls,
  running: boolean,
  onOver: (game: Game) => void,
  /** Lo que enseña el canvas: la partida entera o, si se juega en la sala, su marcador. */
  view: NonNullable<GameInfo['display']>,
) {
  const gameRef = useRef<Game | null>(null);
  gameRef.current ??= newGame(info);
  // La sala lee de aquí la partida que se juega sobre un mueble.
  useEffect(() => {
    live.game = gameRef.current;
    return () => {
      live.game = null;
    };
  }, []);
  const onOverRef = useRef(onOver);
  onOverRef.current = onOver;

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const paint = () => {
      const { width, height } = view.screen;
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      view.draw(ctx, gameRef.current!);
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
  }, [canvasRef, view, controls, running]);

  return {
    restart: () => {
      controls.reset();
      gameRef.current = live.game = newGame(info);
    },
    score: () => gameRef.current?.score ?? 0,
  };
}
