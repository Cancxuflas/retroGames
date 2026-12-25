import { PerformanceMonitor } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Suspense, useEffect } from 'react';
import type { OpenZone } from '../zones/types';
import { lowerQuality, useStage } from './stage';

/** Avisa cuando la zona ya está montada y deja el escenario limpio al salir de ella. */
function ZoneStatus() {
  useEffect(() => {
    useStage.setState({ status: 'ready' });
    return () => useStage.setState({ status: 'loading', paused: false, pointing: false });
  }, []);
  return null;
}

/** El único Canvas de la web: monta solo la zona activa. */
export default function StageCanvas({ zone }: { zone: OpenZone }) {
  const { quality, paused, pointing } = useStage();
  return (
    <Canvas
      className="scene"
      style={{ cursor: pointing ? 'pointer' : 'default' }}
      frameloop={paused ? 'never' : 'always'}
      dpr={quality === 0 ? 1 : [1, 1.75]}
      camera={{ position: [0, 1.75, 5.4], fov: 50, near: 0.05, far: 30 }}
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
