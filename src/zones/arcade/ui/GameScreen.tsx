import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { unlock } from '../../../achievements/store';
import { SoundButton } from '../../../core/SoundButton';
import { unlockAudio } from '../../../engine/audio';
import { live } from '../../../engine/live';
import { Controls } from '../../../engine/controls';
import type { Game } from '../../../engine/types';
import { type GameId, type GameInfo, gameById } from '../../../games/registry';
import { rewards } from '../rewards';
import { leaveGame } from '../route';
import { useArcade } from '../store';
import { TouchControls } from './TouchControls';
import { useGameLoop } from './useGameLoop';

type Phase = 'ready' | 'playing' | 'paused' | 'over';

const WHOLE_GAME = (info: GameInfo): NonNullable<GameInfo['display']> => ({
  screen: info.screen,
  draw: (ctx, game) => game.draw(ctx),
});

/** `roomReady`: la sala 3D funciona y puede mostrar la partida sobre el mueble. */
export function GameScreen({ id, roomReady }: { id: GameId; roomReady: boolean }) {
  const info = gameById(id);
  const inRoom = roomReady && info.display !== undefined;
  const display = useMemo(() => (inRoom ? info.display! : WHOLE_GAME(info)), [inRoom, info]);
  const best = useArcade((state) => state.best[id] ?? 0);
  const [phase, setPhase] = useState<Phase>('ready');
  const [result, setResult] = useState({ score: 0, isRecord: false, ending: '', epilogue: '' });
  const [controls] = useState(() => new Controls());
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  /** Guarda la puntuación y reparte los logros que merezca. */
  const settle = useCallback(
    (game: Pick<Game, 'score' | 'isOver' | 'won'>) => {
      const before = useArcade.getState().best;
      const isRecord = useArcade.getState().record(id, game.score);
      rewards(id, game, before, useArcade.getState().best).forEach(unlock);
      return isRecord;
    },
    [id],
  );
  const finish = useCallback(
    (game: Game) => {
      const { score, ending, epilogue } = game;
      const isRecord = settle(game);
      setResult({ score, isRecord, ending: ending ?? '', epilogue: epilogue ?? '' });
      setPhase('over');
    },
    [settle],
  );
  const { restart, score } = useGameLoop(
    canvas,
    info,
    controls,
    phase === 'playing',
    finish,
    display,
  );

  const pause = useCallback(() => {
    controls.reset();
    setPhase((current) => (current === 'playing' ? 'paused' : current));
  }, [controls]);

  const play = useCallback(() => {
    unlockAudio();
    if (phase === 'over') restart();
    controls.reset();
    setPhase('playing');
  }, [phase, restart, controls]);

  // Salir a mitad de partida también cuenta para el récord, sea con Esc o con el botón Atrás.
  const lastScore = useRef(score);
  lastScore.current = score;
  useEffect(() => () => void settle({ score: lastScore.current(), isOver: false }), [settle]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code === 'Escape') {
        event.preventDefault();
        if (!event.repeat) leaveGame();
      } else if (event.code === 'KeyP' && !event.repeat) {
        if (phase === 'playing') pause();
        else if (phase === 'paused') play();
      } else if (phase === 'playing' && controls.keyDown(event.code)) {
        // Evita que las flechas desplacen la página y que espacio pulse un botón.
        event.preventDefault();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => controls.release(event.code);
    const onHide = () => document.hidden && pause();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', pause);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', pause);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [phase, controls, pause, play]);

  // El botón enfocado se quita al empezar: sin esto, espacio podría pulsar otro.
  useEffect(() => {
    if (phase === 'playing') canvas.current?.focus({ preventScroll: true });
  }, [phase]);

  // La cámara de la sala encuadra la mesa en el hueco que dejan los mandos.
  useEffect(() => {
    if (!inRoom) return;
    const measure = () => {
      const box = stage.current!.getBoundingClientRect();
      live.area = {
        top: box.top,
        left: box.left,
        right: innerWidth - box.right,
        bottom: innerHeight - box.bottom,
      };
    };
    const observer = new ResizeObserver(measure);
    observer.observe(stage.current!);
    observer.observe(document.documentElement);
    return () => {
      observer.disconnect();
      live.area = null;
    };
  }, [inRoom]);

  const style = { '--color': info.color, '--accent': info.accent,
    '--ratio': info.screen.width / info.screen.height,
  } as CSSProperties;
  const layout = inRoom ? 'play in-room' : info.screen.width > info.screen.height ? 'play wide' : 'play';
  const screen = <canvas ref={canvas} tabIndex={-1} role="img" aria-label={`Partida de ${info.title}`} />;
  return (
    <main className={layout} style={style}>
      <header>
        <button type="button" className="ghost" onClick={leaveGame}>
          Volver a la sala
        </button>
        <SoundButton />
        <button type="button" className="ghost" onClick={pause} disabled={phase !== 'playing'}>
          Pausa
        </button>
      </header>
      <aside className="about" aria-label="Sobre el juego">
        <h1>{info.title}</h1>
        <p>{info.goal}</p>
      </aside>
      {inRoom && <div className="marker">{screen}</div>}
      <div ref={stage} className={inRoom ? 'stage' : 'crt'}>
        {!inRoom && screen}
        {phase !== 'playing' && (
          <div className="overlay" role="dialog" aria-label={info.title}>
            {phase === 'ready' && (
              <>
                <h2>{info.title}</h2>
                <p>{info.goal}</p>
                <p className="keys">{info.controls}</p>
              </>
            )}
            {phase === 'paused' && <h2>En pausa</h2>}
            {phase === 'over' && (
              <>
                <h2>{result.ending || (result.isRecord ? '¡Nuevo récord!' : 'Fin de la partida')}</h2>
                <p className="score">{result.score.toLocaleString('es-ES')}</p>
                {result.epilogue && <p>{result.epilogue}</p>}
                <p>
                  {result.isRecord
                    ? 'Es tu mejor puntuación'
                    : `Tu récord es ${best.toLocaleString('es-ES')}`}
                </p>
              </>
            )}
            <StartButton key={phase} delay={phase === 'over' ? 600 : 0} onClick={play}>
              {phase === 'ready' ? 'Jugar' : phase === 'paused' ? 'Seguir' : 'Jugar otra vez'}
            </StartButton>
          </div>
        )}
      </div>
      <aside className="help" aria-label="Récord y controles">
        <h3>Récord</h3>
        <p className="score">{best.toLocaleString('es-ES')}</p>
        <h3>Controles</h3>
        <p>{info.controls}</p>
        {info.moves && (
          <dl>
            {info.moves.map(([name, keys]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{keys}</dd>
              </div>
            ))}
          </dl>
        )}
        <p>P para pausar, Esc para salir</p>
      </aside>
      <TouchControls controls={controls} touch={info.touch} />
    </main>
  );
}

/** Coge el foco para empezar con el teclado; la espera evita reinicios por inercia. */
function StartButton(props: { delay: number; onClick: () => void; children: string }) {
  const { delay, onClick, children } = props;
  const [enabled, setEnabled] = useState(delay === 0);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (enabled) {
      button.current?.focus({ preventScroll: true });
      return;
    }
    const timer = setTimeout(() => setEnabled(true), delay);
    return () => clearTimeout(timer);
  }, [enabled, delay]);
  return (
    <button ref={button} type="button" className="start" disabled={!enabled} onClick={onClick}>
      {children}
    </button>
  );
}
