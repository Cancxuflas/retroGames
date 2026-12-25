import { type CSSProperties, useEffect, useRef } from 'react';
import { SITE } from '../../config/site';
import { SoundButton } from '../../core/SoundButton';
import { useStage } from '../../core/stage';
import { unlockAudio } from '../../engine/audio';
import { ZONES } from '../registry';
import { highlight, selectZone, useMap } from './store';

export default function MapInterface() {
  const { highlighted, target, notice } = useMap();
  const failed = useStage((state) => state.status === 'failed');
  const list = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new ResizeObserver(() =>
      useMap.setState({ bottom: innerHeight - list.current!.getBoundingClientRect().top }),
    );
    observer.observe(list.current!);
    observer.observe(document.documentElement);
    return () => {
      observer.disconnect();
      useMap.setState({ highlighted: null, target: null, notice: null });
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => useMap.setState({ notice: null }), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  return (
    <main className={target ? 'map leaving' : 'map'}>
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
        <SoundButton />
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
