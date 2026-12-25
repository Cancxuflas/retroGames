import { type KeyboardEvent, type PointerEvent, Suspense, useEffect, useRef } from 'react';
import { Boundary } from '../../../core/Boundary';
import { Icon } from './Icon';
import type { Program } from './registry';
import { useDesktop } from './store';
import * as manager from './windows';

const EDGES: readonly manager.Edge[] = [
  { x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 1, y: 0 },
  { x: -1, y: -1 }, { x: 1, y: -1 }, { x: -1, y: 1 }, { x: 1, y: 1 },
];
const ARROWS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-16, 0],
  ArrowRight: [16, 0],
  ArrowUp: [0, -16],
  ArrowDown: [0, 16],
};

/** Sigue el puntero hasta que se suelta y entrega cuánto se ha movido. */
function drag(event: PointerEvent<HTMLElement>, onMove: (dx: number, dy: number) => void) {
  if (event.button !== 0) return;
  const target = event.currentTarget;
  const { clientX, clientY, pointerId } = event;
  target.setPointerCapture(pointerId);
  const stop = new AbortController();
  const { signal } = stop;
  (target as HTMLElement).addEventListener('pointermove', (e) => onMove(e.clientX - clientX, e.clientY - clientY), { signal });
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    target.addEventListener(end, () => stop.abort(), { signal });
  }
}

interface Props {
  program: Program;
  state: manager.WindowState;
  active: boolean;
  order: number;
  /** En pantallas pequeñas cada ventana lo ocupa todo. */
  compact: boolean;
}

export function Window({ program, state, active, order, compact }: Props) {
  const { id, title, Component } = program;
  const apply = useDesktop((desktop) => desktop.apply);
  const frame = useRef<HTMLElement>(null);
  const isFull = compact || state.maximized;

  // Al abrirla o traerla al frente, el foco entra en ella si no estaba ya dentro.
  useEffect(() => {
    if (active && !frame.current!.contains(document.activeElement)) frame.current!.focus({ preventScroll: true });
  }, [active]);

  const toggle = () => !compact && apply((windows) => manager.toggleMaximized(windows, id));
  const onKeyDown = (event: KeyboardEvent) => {
    const arrow = ARROWS[event.key];
    if (!arrow || isFull) return;
    event.preventDefault();
    const [dx, dy] = arrow;
    apply((windows, area) =>
      event.shiftKey
        ? manager.resize(windows, state, { x: dx ? 1 : 0, y: dy ? 1 : 0 }, dx, dy, area)
        : manager.move(windows, id, state.x + dx, state.y + dy, area),
    );
  };

  return (
    <section
      ref={frame}
      role="dialog"
      aria-label={title}
      tabIndex={-1}
      hidden={state.minimized}
      className={`window${active ? ' active' : ''}${isFull ? ' full' : ''}`}
      style={{
        zIndex: order + 1,
        ...(!isFull && { left: state.x, top: state.y, width: state.width, height: state.height }),
      }}
      onPointerDownCapture={() => !active && apply((windows) => manager.focus(windows, id))}
      onFocus={() => !active && apply((windows) => manager.focus(windows, id))}
    >
      <header>
        <button
          type="button"
          className="title"
          aria-label={`Ventana ${title}: ${state.maximized ? 'restaurar' : 'maximizar'}`}
          onKeyDown={onKeyDown}
          // El ratón maximiza con doble clic; el teclado, con Intro (un clic sin puntero).
          onClick={(event) => event.detail === 0 && toggle()}
          onDoubleClick={toggle}
          onPointerDown={(event) => {
            if (!isFull) drag(event, (dx, dy) => apply((windows, area) => manager.move(windows, id, state.x + dx, state.y + dy, area)));
          }}
        >
          <Icon program={program} />
          {title}
        </button>
        <button type="button" aria-label={`Minimizar ${title}`} onClick={() => apply((windows) => manager.minimize(windows, id))}>
          <svg viewBox="0 0 12 12"><path d="M2 9h8" /></svg>
        </button>
        {!compact && (
          <button type="button" aria-label={`${state.maximized ? 'Restaurar' : 'Maximizar'} ${title}`} onClick={toggle}>
            <svg viewBox="0 0 12 12"><path d={state.maximized ? 'M2 4.5h5.5V10H2zM4.5 4.5V2H10v5.5H7.5' : 'M2 2h8v8H2z'} /></svg>
          </button>
        )}
        <button type="button" className="close" aria-label={`Cerrar ${title}`} onClick={() => apply((windows) => manager.close(windows, id))}>
          <svg viewBox="0 0 12 12"><path d="M2 2l8 8M10 2l-8 8" /></svg>
        </button>
      </header>
      <div className="content" tabIndex={0} role="group" aria-label={`Contenido de ${title}`}>
        <Boundary fallback={<p className="empty" role="alert">No se ha podido abrir este programa. Prueba a recargar la página.</p>}>
          <Suspense fallback={<p className="empty">Abriendo…</p>}>
            <Component />
          </Suspense>
        </Boundary>
      </div>
      {!isFull &&
        EDGES.map((edge) => (
          <div
            key={`${edge.x},${edge.y}`}
            className="edge"
            data-x={edge.x}
            data-y={edge.y}
            onPointerDown={(event) => drag(event, (dx, dy) => apply((windows, area) => manager.resize(windows, state, edge, dx, dy, area)))}
          />
        ))}
    </section>
  );
}
