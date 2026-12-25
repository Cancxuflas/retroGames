import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { useArcade } from './store';
import { GameScreen } from './ui/GameScreen';
import { Lobby } from './ui/Lobby';
import { SceneBoundary } from './ui/SceneBoundary';

const Scene = lazy(() => import('./room/Scene'));

/** Los rótulos se pintan en canvas, así que las fuentes deben estar cargadas antes. */
function useFonts() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    const fonts = ['400 40px Monoton', '600 20px "Chakra Petch"', '700 20px "Chakra Petch"'];
    const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
    void Promise.race([Promise.allSettled(fonts.map((f) => document.fonts.load(f))), timeout]).then(
      () => active && setReady(true),
    );
    return () => {
      active = false;
    };
  }, []);
  return ready;
}

export function App() {
  const fontsReady = useFonts();
  const [scene, setScene] = useState<'loading' | 'ready' | 'failed'>('loading');
  const view = useArcade((state) => state.view);
  const gameId = useArcade((state) => state.gameId);
  const fail = useCallback(() => setScene('failed'), []);

  // Sin sala 3D no hay viaje de cámara: se entra directamente al juego.
  useEffect(() => {
    if (scene === 'failed' && view === 'approach') useArcade.getState().arrive();
  }, [scene, view]);

  return (
    <>
      {fontsReady && (
        <SceneBoundary onFail={fail}>
          <Suspense fallback={null}>
            <Scene onReady={() => setScene('ready')} />
          </Suspense>
        </SceneBoundary>
      )}
      {scene === 'loading' && <p className="loading">Encendiendo las máquinas…</p>}
      {view === 'room' && <Lobby sceneFailed={scene === 'failed'} />}
      {view === 'play' && gameId && (
        <GameScreen key={gameId} id={gameId} roomReady={scene === 'ready'} />
      )}
    </>
  );
}
