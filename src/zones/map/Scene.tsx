import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { useEffect } from 'react';
import { useStage } from '../../core/stage';
import { useStaticShadows } from '../../core/useStaticShadows';
import { ZONES } from '../registry';
import { MapCamera } from './MapCamera';
import { Plaza } from './Plaza';
import { Plot } from './Plot';
import { useMap } from './store';

export default function MapScene() {
  const quality = useStage((state) => state.quality);
  const pointing = useMap((state) =>
    ZONES.some(({ id, status }) => id === state.highlighted && status === 'open'),
  );
  useEffect(() => useStage.setState({ pointing }), [pointing]);

  useStaticShadows();

  return (
    <>
      <color attach="background" args={['#1b1f4a']} />
      <hemisphereLight args={['#c4ccff', '#6a5a92', 2.3]} />
      <directionalLight
        position={[13, 19, 9]}
        color="#ffdcb8"
        intensity={3.1}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-left={-17}
        shadow-camera-right={17}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
        shadow-camera-far={50}
      />
      <MapCamera />
      <Plaza />
      {ZONES.map((zone) => (
        <Plot key={zone.id} zone={zone} />
      ))}
      <EffectComposer multisampling={quality === 0 ? 0 : 4}>
        <Bloom mipmapBlur intensity={0.55} luminanceThreshold={0.9} luminanceSmoothing={0.2} />
        <Vignette offset={0.3} darkness={0.45} />
      </EffectComposer>
    </>
  );
}
