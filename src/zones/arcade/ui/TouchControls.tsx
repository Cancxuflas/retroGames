import type { PointerEvent } from 'react';
import type { Control, Controls } from '../../../engine/controls';
import type { Direction } from '../../../engine/types';
import type { GameInfo } from '../../../games/registry';

const ARROWS: Record<Direction, { label: string; angle: number }> = {
  up: { label: 'Arriba', angle: -90 },
  left: { label: 'Izquierda', angle: 180 },
  right: { label: 'Derecha', angle: 0 },
  down: { label: 'Abajo', angle: 90 },
};

export function TouchControls({ controls, touch }: { controls: Controls; touch: GameInfo['touch'] }) {
  const bind = (control: Control) => {
    const release = (event: PointerEvent) => controls.release(`touch-${event.pointerId}`);
    return {
      type: 'button' as const,
      tabIndex: -1,
      onPointerDown: (event: PointerEvent) => {
        event.preventDefault();
        controls.press(`touch-${event.pointerId}`, control);
      },
      onPointerUp: release,
      onPointerCancel: release,
      onLostPointerCapture: release,
      onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
    };
  };
  const directions: Direction[] = touch.vertical
    ? ['up', 'left', 'right', 'down']
    : ['left', 'right'];

  return (
    <div className={touch.split ? 'touch split' : 'touch'}>
      <div className={touch.vertical ? 'pad cross' : 'pad'}>
        {directions.map((direction) => (
          <button
            key={direction}
            {...bind(direction)}
            className={direction}
            aria-label={ARROWS[direction].label}
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              style={{ transform: `rotate(${ARROWS[direction].angle}deg)` }}
            >
              <path d="M8 4l10 8-10 8z" />
            </svg>
          </button>
        ))}
      </div>
      {touch.buttons.length > 0 && (
        <div className="buttons">
          {touch.buttons.map(({ control, label }) => (
            <button key={control} {...bind(control)} className="fire">
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
