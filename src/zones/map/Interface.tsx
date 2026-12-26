import { type CSSProperties, useEffect } from 'react';
import { SITE } from '../../config/site';
import { SoundControls } from '../../core/SoundControls';
import { useStage } from '../../core/stage';
import { enterZone } from '../../core/travel';
import { useBottomBar } from '../../core/useBottomBar';
import { useNotice } from '../../core/useNotice';
import { unlockAudio } from '../../engine/audio';
import { PROJECTS_PATH } from '../bedroom/route';
import { ZONES } from '../registry';
import { highlight, selectZone, useMap } from './store';

const clearNotice = () => useMap.setState({ notice: null });

export default function MapInterface() {
  const { highlighted, target, notice } = useMap();
  const failed = useStage((state) => state.status === 'failed');
  const list = useBottomBar<HTMLElement>();
  useNotice(notice, clearNotice);
  useEffect(() => () => useMap.setState({ highlighted: null, target: null, notice: null }), []);

  return (
    <main className={['hud', !failed && 'day', target && 'leaving'].filter(Boolean).join(' ')}>
      <header>
        <div>
          <h1>{SITE.name}</h1>
          <p role="status" className={notice ? 'notice' : undefined}>
            {notice ??
              (failed
                ? 'Tu navegador no puede mostrar el mapa en 3D, pero puedes entrar desde aquí.'
                : 'Elige adónde quieres ir')}
          </p>
        </div>
        <div className="tools">
          <button type="button" className="ghost" onClick={() => enterZone(...PROJECTS_PATH)}>
            Ver mis proyectos
          </button>
          <SoundControls />
        </div>
      </header>
      <nav ref={list} aria-label="Zonas">
        {ZONES.map((zone) => (
          <button
            key={zone.id}
            type="button"
            className={highlighted === zone.id ? 'place on' : 'place'}
            style={{ '--color': zone.place.color } as CSSProperties}
            aria-disabled={zone.status === 'soon'}
            onClick={() => {
              unlockAudio();
              selectZone(zone.id);
            }}
            onPointerEnter={() => highlight(zone.id)}
            onPointerLeave={() => highlight(null)}
            // Solo con teclado: tras un clic, el realce se quedaría pegado.
            onFocus={(event) => event.target.matches(':focus-visible') && highlight(zone.id)}
            onBlur={() => highlight(null)}
          >
            <strong>{zone.title}</strong>
            {zone.status === 'soon' && <em>Próximamente</em>}
            <span className="about-place">{zone.description}</span>
          </button>
        ))}
      </nav>
    </main>
  );
}
