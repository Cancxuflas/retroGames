import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { useEffect } from 'react';
import { useStage } from '../../core/stage';
import { useStaticShadows } from '../../core/useStaticShadows';
import { ZONES } from '../registry';
import { MapCamera } from './MapCamera';
import { People } from './People';
import { Plaza } from './Plaza';
import { Plot } from './Plot';
import { useMap } from './store';
import { Boats, Water } from './Water';

export default function MapScene() {
  const quality = useStage((state) => state.quality);
  const pointing = useMap((state) =>
    ZONES.some(({ id, status }) => id === state.highlighted && status === 'open'),
  );
  useEffect(() => useStage.setState({ pointing }), [pointing]);

  useStaticShadows();

  return (
    <>
      <color attach="background" args={['#f3e4d3']} />
      <hemisphereLight args={['#dfe6ff', '#d9b79a', 1.95]} />
      <directionalLight
        position={[-7, 21, 16]}
        color="#ffe2bd"
        intensity={2.8}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-left={-19}
        shadow-camera-right={19}
        shadow-camera-top={17}
        shadow-camera-bottom={-17}
        shadow-camera-far={60}
      />
      <MapCamera />
      <Water />
      <Plaza />
      <Boats />
      <People />
      {ZONES.map((zone) => (
        <Plot key={zone.id} zone={zone} />
      ))}
      <EffectComposer multisampling={quality === 0 ? 0 : 4}>
        <Bloom mipmapBlur intensity={0.55} luminanceThreshold={1.1} luminanceSmoothing={0.2} />
        <Vignette offset={0.3} darkness={0.22} />
      </EffectComposer>
    </>
  );
}
