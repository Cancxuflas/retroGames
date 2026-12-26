import { lazy, Suspense, useEffect, useState } from 'react';
import { News } from './achievements/News';
import { visitZone } from './achievements/store';
import { SITE } from './config/site';
import { Boundary } from './core/Boundary';
import { useStage } from './core/stage';
import { useNavigation } from './core/useNavigation';
import { MAP, openZone, ZONES } from './zones/registry';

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

const OPEN_ZONES = ZONES.filter(({ status }) => status === 'open').map(({ id }) => id);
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
  const { status, covered } = useStage();
  const zoneId = useNavigation((state) => state.path[0]);
  const zone = openZone(zoneId) ?? MAP;

  useEffect(() => {
    // Una dirección desconocida o de una zona sin abrir lleva al mapa.
    const { path, replace } = useNavigation.getState();
    if (zoneId === undefined) return;
    if (zone === MAP) replace([]);
    // Se llegó con el nombre antiguo de la zona: se corrige sin perder el resto.
    else if (zone.id !== zoneId) replace([zone.id, ...path.slice(1)]);
  }, [zoneId, zone]);
  useEffect(() => {
    if (zone !== MAP) visitZone(zone.id, OPEN_ZONES);
    document.title = zone === MAP ? SITE.name : `${zone.title} · ${SITE.name}`;
    return () => useStage.setState({ from: zone.id });
  }, [zone]);

  return (
    <>
      {fontsReady && (
        <Boundary onFail={failScene}>
          <Suspense fallback={null}>
            <StageCanvas zone={zone} />
          </Suspense>
        </Boundary>
      )}
      <div aria-live="polite" className={status === 'loading' || covered ? 'veil on' : 'veil'}>
        {status === 'loading' && <p>{zone.loading}</p>}
      </div>
      <Boundary key={zone.id} fallback={BROKEN}>
        <Suspense fallback={null}>
          <zone.Interface />
        </Suspense>
      </Boundary>
      <News />
    </>
  );
}
