import { type CSSProperties, useEffect } from 'react';
import { SoundControls } from '../../../core/SoundControls';
import { exitZone } from '../../../core/travel';
import { unlockAudio } from '../../../engine/audio';
import { GAMES } from '../../../games/registry';
import { machineOf } from '../room/layout';
import { selectGame } from '../route';
import { useArcade } from '../store';

export function Lobby({ sceneFailed }: { sceneFailed: boolean }) {
  const { best, highlighted, notice, highlight, notify } = useArcade();

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => notify(null), 3500);
    return () => clearTimeout(timer);
  }, [notice, notify]);

  return (
    <div className="lobby">
      <header>
        <h1>Extra Life</h1>
        <div className="tools">
          <button type="button" className="ghost" onClick={exitZone}>
            Volver al mapa
          </button>
          <SoundControls />
        </div>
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
                  selectGame(game.id);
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
