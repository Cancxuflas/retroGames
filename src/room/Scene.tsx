import { PerformanceMonitor } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { useState } from 'react';
import { useArcade } from '../store';
import { CameraRig } from './CameraRig';
import { Room } from './Room';

const isTouch = () => matchMedia('(pointer: coarse)').matches;

/** Niveles de calidad: 2 completo · 1 sin reflejos · 0 además a menor resolución. */
export default function Scene({ onReady }: { onReady: () => void }) {
  const playing = useArcade((state) => state.view === 'play');
  const pointing = useArcade((state) => state.highlighted !== null);
  const [quality, setQuality] = useState(() => (isTouch() ? 1 : 2));

  return (
    <Canvas
      className="scene"
      style={{ cursor: pointing ? 'pointer' : 'default' }}
      // Durante la partida la sala está tapada: no se gasta GPU en ella.
      frameloop={playing ? 'never' : 'always'}
      dpr={quality === 0 ? 1 : [1, 1.75]}
      camera={{ position: [0, 1.75, 5.4], fov: 50, near: 0.05, far: 30 }}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      onCreated={onReady}
    >
      <PerformanceMonitor onDecline={() => setQuality((q) => Math.max(0, q - 1))} />
      <CameraRig />
      <Room reflections={quality === 2} />
      <EffectComposer multisampling={quality === 0 ? 0 : 4}>
        <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.85} luminanceSmoothing={0.25} />
        <Vignette offset={0.25} darkness={0.6} />
      </EffectComposer>
    </Canvas>
  );
}
