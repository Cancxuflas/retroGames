import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { unlockAudio } from '../engine/audio';
import { Controls } from '../engine/controls';
import type { Game } from '../engine/types';
import { type GameId, gameById } from '../games/registry';
import { useArcade } from '../store';
import { SoundButton } from './SoundButton';
import { TouchControls } from './TouchControls';
import { useGameLoop } from './useGameLoop';

type Phase = 'ready' | 'playing' | 'paused' | 'over';

export function GameScreen({ id }: { id: GameId }) {
  const info = gameById(id);
  const best = useArcade((state) => state.best[id] ?? 0);
  const [phase, setPhase] = useState<Phase>('ready');
  const [result, setResult] = useState({ score: 0, isRecord: false, ending: '' });
  const [controls] = useState(() => new Controls());
  const canvas = useRef<HTMLCanvasElement>(null);

  const finish = useCallback(
    ({ score, ending }: Game) => {
      const isRecord = useArcade.getState().record(id, score);
      setResult({ score, isRecord, ending: ending ?? '' });
      setPhase('over');
    },
    [id],
  );
  const { restart, score } = useGameLoop(canvas, info, controls, phase === 'playing', finish);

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

  const leave = useCallback(() => {
    // Salir a mitad de partida también cuenta para el récord.
    const { record, leave: goToRoom } = useArcade.getState();
    record(id, score());
    goToRoom();
  }, [id, score]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code === 'Escape') {
        event.preventDefault();
        if (!event.repeat) leave();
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
  }, [phase, controls, pause, play, leave]);

  // El botón enfocado se quita al empezar: sin esto, espacio podría pulsar otro.
  useEffect(() => {
    if (phase === 'playing') canvas.current?.focus({ preventScroll: true });
  }, [phase]);

  const style = { '--color': info.color, '--accent': info.accent,
    '--ratio': info.screen.width / info.screen.height,
  } as CSSProperties;
  return (
    <main className={info.screen.width > info.screen.height ? 'play wide' : 'play'} style={style}>
      <header>
        <button type="button" className="ghost" onClick={leave}>
          Volver a la sala
        </button>
        <SoundButton />
        <button type="button" className="ghost" onClick={pause} disabled={phase !== 'playing'}>
          Pausa
        </button>
      </header>
      <aside className="about">
        <h1>{info.title}</h1>
        <p>{info.goal}</p>
      </aside>
      <div className="crt">
        <canvas ref={canvas} tabIndex={-1} aria-label={`Partida de ${info.title}`} />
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
      <aside className="help">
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
