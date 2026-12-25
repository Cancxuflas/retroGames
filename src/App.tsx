import { lazy, Suspense, useEffect, useState } from 'react';
import { SITE } from './config/site';
import { Boundary } from './core/Boundary';
import { useStage } from './core/stage';
import { useNavigation } from './core/useNavigation';
import { homeZone, openZone } from './zones/registry';

const StageCanvas = lazy(() => import('./core/StageCanvas'));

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

const failScene = () => useStage.setState({ status: 'failed' });

const BROKEN = (
  <div className="broken" role="alert">
    <p>No se ha podido cargar esta parte. Puede que haya una versión nueva de la web.</p>
    <button type="button" className="ghost" onClick={() => location.reload()}>
      Recargar
    </button>
  </div>
);

/** Muestra la zona que indica la dirección: su escena 3D y, encima, su interfaz. */
export function App() {
  const fontsReady = useFonts();
  const status = useStage((state) => state.status);
  const zoneId = useNavigation((state) => state.path[0]);
  const zone = openZone(zoneId) ?? homeZone();

  useEffect(() => {
    if (zoneId !== zone.id) useNavigation.getState().replace([zone.id]);
    document.title = `${zone.title} · ${SITE.name}`;
  }, [zoneId, zone]);

  return (
    <>
      {fontsReady && (
        <Boundary onFail={failScene}>
          <Suspense fallback={null}>
            <StageCanvas zone={zone} />
          </Suspense>
        </Boundary>
      )}
      {status === 'loading' && <p className="loading">{zone.loading}</p>}
      <Boundary key={zone.id} fallback={BROKEN}>
        <Suspense fallback={null}>
          <zone.Interface />
        </Suspense>
      </Boundary>
    </>
  );
}
