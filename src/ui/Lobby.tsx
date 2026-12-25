import { type CSSProperties, useEffect } from 'react';
import { unlockAudio } from '../engine/audio';
import { GAMES } from '../games/registry';
import { CABINETS } from '../room/layout';
import { useArcade } from '../store';
import { SoundButton } from './SoundButton';

const machineOf = (id: string) => CABINETS.find((cabinet) => cabinet.game === id)?.key ?? null;

export function Lobby({ sceneFailed }: { sceneFailed: boolean }) {
  const { best, highlighted, notice, select, highlight, notify } = useArcade();

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => notify(null), 3500);
    return () => clearTimeout(timer);
  }, [notice, notify]);

  return (
    <div className="lobby">
      <header>
        <h1>Sala Neón</h1>
        <SoundButton />
      </header>
      <footer>
        <p role="status">
          {notice ??
            (sceneFailed
              ? 'Tu navegador no puede mostrar la sala en 3D, pero puedes jugar desde aquí.'
              : 'Elige una máquina para jugar')}
        </p>
        <nav aria-label="Juegos">
          {GAMES.map((game) => {
            const machine = machineOf(game.id);
            return (
              <button
                key={game.id}
                type="button"
                className={highlighted === machine ? 'machine on' : 'machine'}
                style={{ '--color': game.color } as CSSProperties}
                onClick={() => {
                  unlockAudio();
                  select(game.id);
                }}
                onPointerEnter={() => highlight(machine)}
                onPointerLeave={() => highlight(null)}
                onFocus={() => highlight(machine)}
                onBlur={() => highlight(null)}
              >
                <strong>{game.title}</strong>
                <span>
                  {best[game.id] ? `Récord ${best[game.id]!.toLocaleString('es-ES')}` : 'Sin récord'}
                </span>
              </button>
            );
          })}
        </nav>
      </footer>
    </div>
  );
}
