import { enterZone } from '../../../../core/travel';
import { GAMES } from '../../../../games/registry';
import { ARCADE_ID } from '../../../arcade/route';
import { useArcade } from '../../../arcade/store';

export default function Records() {
  const best = useArcade((state) => state.best);
  return (
    <div className="page">
      <p>Tus mejores partidas en la sala recreativa.</p>
      <ul className="records">
        {GAMES.map(({ id, title, color }) => (
          <li key={id} style={{ '--color': color } as React.CSSProperties}>
            <strong>{title}</strong>
            <span>{best[id]?.toLocaleString('es') ?? 'Sin jugar'}</span>
            <button type="button" aria-label={`Jugar a ${title}`} onClick={() => enterZone(ARCADE_ID, id)}>
              Jugar
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
