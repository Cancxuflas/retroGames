import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { useStage } from '../../../core/stage';
import { useBedroom } from '../store';
import { screenRect } from './screen';
import { useDesktop } from './store';

const loadDesktop = () => import('./Desktop');
const Desktop = lazy(loadDesktop);

function useViewport() {
  const [size, setSize] = useState({ width: innerWidth, height: innerHeight });
  useEffect(() => {
    const update = () => setSize({ width: innerWidth, height: innerHeight });
    addEventListener('resize', update);
    return () => removeEventListener('resize', update);
  }, []);
  return size;
}

/** Pantalla del ordenador: HTML de verdad, colocado justo sobre el cristal del monitor 3D. */
export function Computer({ program }: { program: string }) {
  const seated = useBedroom((state) => state.seated);
  const booted = useDesktop((state) => state.booted);
  const status = useStage((state) => state.status);
  const viewport = useViewport();
  const isFlat = status === 'failed';
  const isOn = isFlat || (seated && status === 'ready');
  const { framed, ...rect } = useMemo(() => screenRect(viewport), [viewport]);

  useEffect(() => void loadDesktop(), []);
  // Con el escritorio delante, la habitación no cambia: se deja de dibujar hasta levantarse.
  useEffect(() => {
    if (!isOn || !booted) return;
    const timer = setTimeout(() => useStage.setState({ paused: true }), 700);
    return () => {
      clearTimeout(timer);
      useStage.setState({ paused: false });
    };
  }, [isOn, booted, viewport]);

  return (
    <div className="at-computer">
      {isOn && (
        <div className={framed && !isFlat ? 'monitor framed' : 'monitor'} style={rect}>
          <Suspense fallback={null}>
            <Desktop program={program} />
          </Suspense>
        </div>
      )}
    </div>
  );
}
