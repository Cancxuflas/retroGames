import { useEffect } from 'react';
import { SoundControls } from '../../core/SoundControls';
import { useStage } from '../../core/stage';
import { exitZone } from '../../core/travel';
import { useBottomBar } from '../../core/useBottomBar';
import { useNotice } from '../../core/useNotice';
import { unlockAudio } from '../../engine/audio';
import { OBJECTS } from './objects';
import { useBedroom } from './store';

const highlight = (highlighted: string | null) => useBedroom.setState({ highlighted });
const clearNotice = () => useBedroom.setState({ notice: null });

export default function BedroomInterface() {
  const { highlighted, notice, ceiling, lamp, petDerek } = useBedroom();
  const failed = useStage((state) => state.status === 'failed');
  const bar = useBottomBar<HTMLElement>();
  useNotice(notice, clearNotice);
  useEffect(() => () => useBedroom.setState({ highlighted: null, notice: null }), []);

  // El sonido necesita un gesto; pulsar un objeto de la escena también vale.
  useEffect(() => {
    window.addEventListener('pointerdown', unlockAudio);
    return () => window.removeEventListener('pointerdown', unlockAudio);
  }, []);

  return (
    <main className="hud">
      <header>
        <div>
          <h1>Mi habitación</h1>
          <p role="status" className={notice ? 'notice' : undefined}>
            {notice ??
              (failed ? 'Tu navegador no puede mostrar la habitación en 3D.' : 'Toca lo que veas señalado con un punto')}
          </p>
        </div>
        <div className="tools">
          <button type="button" className="ghost" onClick={exitZone}>
            Volver al mapa
          </button>
          <SoundControls />
        </div>
      </header>
      <nav ref={bar} className="objects" aria-label="Objetos">
        {[...OBJECTS, ...(petDerek ? [{ id: 'derek', title: 'Acariciar a Derek', isOn: undefined, use: petDerek }] : [])].map(({ id, title, isOn, use }) => (
          <button
            key={id}
            type="button"
            className={highlighted === id ? 'object on' : 'object'}
            aria-pressed={isOn?.({ ceiling, lamp })}
            onClick={() => {
              unlockAudio();
              use();
            }}
            onPointerEnter={() => highlight(id)}
            onPointerLeave={() => highlight(null)}
            onFocus={(event) => event.target.matches(':focus-visible') && highlight(id)}
            onBlur={() => highlight(null)}
          >
            {isOn && <i aria-hidden="true" />}
            {title}
          </button>
        ))}
      </nav>
    </main>
  );
}
