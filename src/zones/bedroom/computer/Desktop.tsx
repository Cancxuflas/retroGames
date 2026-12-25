import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { SoundButton } from '../../../core/SoundButton';
import { reducedMotion } from '../../../core/motion';
import { forgetProgram, standUp } from '../route';
import './desktop.css';
import { Icon } from './Icon';
import { PROGRAMS } from './registry';
import { useDesktop } from './store';
import { Wallpaper } from './Wallpaper';
import { Window } from './Window';
import * as manager from './windows';

const BOOT_MS = 1700;

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 5000);
    return () => clearInterval(timer);
  }, []);
  return (
    <time dateTime={now.toISOString()} title={now.toLocaleDateString('es', { dateStyle: 'full' })}>
      {now.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}
    </time>
  );
}

function Boot() {
  useEffect(() => {
    const done = () => useDesktop.setState({ booted: true });
    const timer = setTimeout(done, reducedMotion() ? 0 : BOOT_MS);
    addEventListener('keydown', done);
    addEventListener('pointerdown', done);
    return () => {
      clearTimeout(timer);
      removeEventListener('keydown', done);
      removeEventListener('pointerdown', done);
    };
  }, []);
  return (
    <div className="boot" role="status">
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M12 8l12 11a26 26 0 0 1 16 0L52 8v26c0 12-9 20-20 20S12 46 12 34z" />
        <circle cx="24" cy="33" r="4" />
        <circle cx="40" cy="33" r="4" />
      </svg>
      <span>Arrancando…</span>
    </div>
  );
}

/** El escritorio del ordenador. `program` llega en la dirección y se abre al entrar. */
export default function Desktop({ program }: { program: string }) {
  const { booted, wallpaper, windows, area, open, apply, resizeArea } = useDesktop();
  const surface = useRef<HTMLDivElement>(null);
  const compact = manager.isCompact(area);
  const active = manager.activeId(windows);

  useLayoutEffect(() => {
    if (!booted) return;
    const element = surface.current!;
    const measure = () => resizeArea({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [booted, resizeArea]);

  useEffect(() => {
    if (!booted || !program) return;
    open(program);
    forgetProgram();
  }, [booted, program, open]);

  // Sin ninguna ventana delante, el foco queda en el escritorio y no se pierde.
  useEffect(() => {
    if (booted && !active) surface.current!.focus({ preventScroll: true });
  }, [booted, active]);

  // Quien llega con un enlace a un programa quiere verlo ya, no ver arrancar.
  useLayoutEffect(() => {
    if (program) useDesktop.setState({ booted: true });
  }, [program]);

  if (!booted) return <Boot />;
  return (
    <main className="desktop" aria-label="Escritorio">
      <Wallpaper id={wallpaper} />
      <div ref={surface} className="surface" tabIndex={-1}>
        <nav className="icons" aria-label="Programas">
          {PROGRAMS.map((item) => (
            <button key={item.id} type="button" onClick={() => open(item.id)}>
              <Icon program={item} />
              {item.title}
            </button>
          ))}
        </nav>
        {windows.list.map((state) => (
          <Window
            key={state.id}
            state={state}
            program={PROGRAMS.find(({ id }) => id === state.id)!}
            active={state.id === active}
            order={windows.stack.indexOf(state.id)}
            compact={compact}
          />
        ))}
      </div>
      <footer className="taskbar">
        <button type="button" className="leave" onClick={standUp}>
          Levantarse
        </button>
        <div className="tasks" role="group" aria-label="Ventanas abiertas">
          {windows.list.map(({ id }) => {
            const item = PROGRAMS.find((candidate) => candidate.id === id)!;
            return (
              <button
                key={id}
                type="button"
                aria-label={item.title}
                aria-pressed={id === active}
                onClick={() => apply((state) => (id === active ? manager.minimize(state, id) : manager.focus(state, id)))}
              >
                <Icon program={item} />
                <span>{item.title}</span>
              </button>
            );
          })}
        </div>
        <SoundButton />
        <Clock />
      </footer>
    </main>
  );
}
