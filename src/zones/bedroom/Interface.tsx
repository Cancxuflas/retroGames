import { useEffect, useRef } from 'react';
import { SoundControls } from '../../core/SoundControls';
import { useStage } from '../../core/stage';
import { exitZone } from '../../core/travel';
import { useBottomBar } from '../../core/useBottomBar';
import { useNotice } from '../../core/useNotice';
import { unlockAudio } from '../../engine/audio';
import { Computer } from './computer/Computer';
import { OBJECTS, type RoomObject } from './objects';
import { useComputerPath } from './route';
import { useBedroom } from './store';

const highlight = (highlighted: string | null) => useBedroom.setState({ highlighted });
const clearNotice = () => useBedroom.setState({ notice: null });

export default function BedroomInterface() {
  const program = useComputerPath();
  const atComputer = program !== null;
  const { highlighted, notice, ceiling, lamp, petDerek, movePlush } = useBedroom();
  const failed = useStage((state) => state.status === 'failed');
  const bar = useBottomBar<HTMLElement>();
  useNotice(notice, clearNotice);
  useEffect(() => () => useBedroom.setState({ highlighted: null, notice: null }), []);

  // Al levantarse, el foco vuelve al botón del ordenador.
  const wasAtComputer = useRef(atComputer);
  useEffect(() => {
    if (wasAtComputer.current && !atComputer) bar.current!.querySelector<HTMLElement>('#ordenador')!.focus({ preventScroll: true });
    if (atComputer) highlight(null);
    wasAtComputer.current = atComputer;
  }, [atComputer, bar]);

  // El sonido necesita un gesto; pulsar un objeto de la escena también vale.
  useEffect(() => {
    window.addEventListener('pointerdown', unlockAudio);
    return () => window.removeEventListener('pointerdown', unlockAudio);
  }, []);

  // Derek y los peluches solo tienen botón cuando están en la escena.
  const buttons: (Pick<RoomObject, 'id' | 'title' | 'isOn'> & { use: (byKeyboard: boolean) => void })[] = [...OBJECTS];
  if (petDerek) buttons.push({ id: 'derek', title: 'Acariciar a Derek', use: petDerek });
  if (movePlush) buttons.push({ id: 'peluches', title: 'Mover un peluche', use: movePlush });

  return (
    <>
      <main className={atComputer ? 'hud leaving' : 'hud'} inert={atComputer}>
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
          {buttons.map(({ id, title, isOn, use }) => (
            <button
              key={id}
              id={id}
              type="button"
              className={highlighted === id ? 'object on' : 'object'}
              aria-pressed={isOn?.({ ceiling, lamp })}
              onClick={(event) => {
                unlockAudio();
                use(event.detail === 0);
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
      {atComputer && <Computer program={program} />}
    </>
  );
}
