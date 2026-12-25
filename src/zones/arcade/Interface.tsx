import { useEffect, useLayoutEffect } from 'react';
import { useStage } from '../../core/stage';
import { useNavigation } from '../../core/useNavigation';
import { GAMES } from '../../games/registry';
import { ARCADE_ID } from './route';
import { useArcade } from './store';
import { GameScreen } from './ui/GameScreen';
import { Lobby } from './ui/Lobby';

/** Menú y partidas de la sala. La dirección decide qué juego está abierto. */
export default function ArcadeInterface() {
  const scene = useStage((state) => state.status);
  const view = useArcade((state) => state.view);
  const gameId = useArcade((state) => state.gameId);
  const wanted = useNavigation((state) => state.path[1]);

  // Antes de pintar: al abrir la dirección de un juego no debe asomar el menú.
  useLayoutEffect(() => {
    const game = GAMES.find(({ id }) => id === wanted);
    if (wanted && !game) useNavigation.getState().replace([ARCADE_ID]);
    useArcade.getState().show(game?.id ?? null);
  }, [wanted]);
  useEffect(
    () => () => {
      useArcade.getState().show(null);
      useArcade.setState({ highlighted: null, notice: null });
    },
    [],
  );

  // Sin sala 3D no hay viaje de cámara: se entra directamente al juego.
  useEffect(() => {
    if (scene === 'failed' && view === 'approach') useArcade.getState().arrive();
  }, [scene, view]);

  return (
    <>
      {view === 'room' && <Lobby sceneFailed={scene === 'failed'} />}
      {view === 'play' && gameId && (
        <GameScreen key={gameId} id={gameId} roomReady={scene === 'ready'} />
      )}
    </>
  );
}
