import { PerformanceMonitor } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useRef, useState } from 'react';
import { WebGLRenderTarget } from 'three';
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

/**
 * Compila de una vez los materiales de la zona, sin parar la página mientras tanto.
 * Si se dejara para el primer fotograma, irían de uno en uno y bloqueando.
 */
function Compile({ onChange }: { onChange: (compiled: boolean) => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let left = false;
    // Las zonas se dibujan en un destino intermedio (el del resplandor) y eso cambia el sombreador.
    const target = new WebGLRenderTarget(1, 1);
    gl.setRenderTarget(target);
    const compiling = gl.compileAsync(scene, camera);
    gl.setRenderTarget(null);
    target.dispose();
    void compiling.then(() => !left && onChange(true));
    return () => {
      left = true;
      onChange(false);
    };
  }, [gl, scene, camera, onChange]);
  return null;
}

/** El único Canvas de la web: monta solo la zona activa. */
export default function StageCanvas({ zone }: { zone: ZoneModule }) {
  const { quality, paused, pointing, status } = useStage();
  const [compiled, setCompiled] = useState(false);
  // Mientras carga no se detiene aunque lo pidan: el telón espera a los primeros fotogramas.
  const isStill = paused && status !== 'loading';
  return (
    <Canvas
      className="scene"
      // Todo lo que se puede hacer en la escena está también en los botones de la interfaz.
      aria-hidden
      style={{ cursor: pointing ? 'pointer' : 'default' }}
      frameloop={isStill || !compiled ? 'never' : 'always'}
      dpr={quality === 0 ? 1 : [1, 1.75]}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
    >
      <PerformanceMonitor onDecline={lowerQuality} />
      <Suspense key={zone.id} fallback={null}>
        <zone.Scene />
        <ZoneStatus />
        <Compile onChange={setCompiled} />
      </Suspense>
    </Canvas>
  );
}
