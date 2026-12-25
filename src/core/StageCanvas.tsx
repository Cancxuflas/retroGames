import { PerformanceMonitor } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { Suspense, useEffect, useRef } from 'react';
import type { ZoneModule } from '../zones/types';
import { lowerQuality, useStage } from './stage';

/** Avisa cuando la zona ya está montada y deja el escenario limpio al salir de ella. */
function ZoneStatus() {
  const frames = useRef(0);
  // El telón se abre con la escena ya dibujada, no mientras se compila.
  useFrame(() => {
    if (++frames.current === 3) useStage.setState({ status: 'ready' });
  });
  useEffect(
    () => () => {
      frames.current = 0;
      useStage.setState({ status: 'loading', covered: false, paused: false, pointing: false });
    },
    [],
  );
  return null;
}

/** El único Canvas de la web: monta solo la zona activa. */
export default function StageCanvas({ zone }: { zone: ZoneModule }) {
  const { quality, paused, pointing, status } = useStage();
  // Mientras carga no se detiene aunque lo pidan: el telón espera a los primeros fotogramas.
  const isStill = paused && status !== 'loading';
  return (
    <Canvas
      className="scene"
      style={{ cursor: pointing ? 'pointer' : 'default' }}
      frameloop={isStill ? 'never' : 'always'}
      dpr={quality === 0 ? 1 : [1, 1.75]}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
    >
      <PerformanceMonitor onDecline={lowerQuality} />
      <Suspense key={zone.id} fallback={null}>
        <zone.Scene />
        <ZoneStatus />
      </Suspense>
    </Canvas>
  );
}
