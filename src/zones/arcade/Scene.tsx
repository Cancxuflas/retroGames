import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { useEffect } from 'react';
import { useStage } from '../../core/stage';
import { gameById } from '../../games/registry';
import { CameraRig } from './room/CameraRig';
import { Room } from './room/Room';
import { useArcade } from './store';

export default function ArcadeScene() {
  const quality = useStage((state) => state.quality);
  const playing = useArcade((state) => state.view === 'play');
  // El pinball se juega sobre el propio mueble, así que la sala sigue viva.
  const inRoom = useArcade((state) => state.gameId !== null && !!gameById(state.gameId).display);
  const pointing = useArcade((state) => state.highlighted !== null);

  useEffect(() => useStage.setState({ pointing }), [pointing]);
  // En los demás juegos la sala queda tapada.
  useEffect(() => useStage.setState({ paused: playing && !inRoom }), [playing, inRoom]);

  return (
    <>
      <CameraRig />
      <Room reflections={quality === 2 && !playing} />
      <EffectComposer multisampling={quality === 0 ? 0 : 4}>
        <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.85} luminanceSmoothing={0.25} />
        <Vignette offset={0.25} darkness={0.6} />
      </EffectComposer>
    </>
  );
}
