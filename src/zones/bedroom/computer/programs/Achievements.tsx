import { type Achievement, ACHIEVEMENTS, FAVORITE_PETS, FRIEND_PETS } from '../../../../achievements/list';
import { useAchievements } from '../../../../achievements/store';
import { Trophy } from '../../../../achievements/Trophy';

const LIST: readonly Achievement[] = ACHIEVEMENTS;
const PETS: Record<string, number> = { amigo: FRIEND_PETS, favorito: FAVORITE_PETS };

export default function Achievements() {
  const { pets, ...progress } = useAchievements();
  const unlocked: readonly string[] = progress.unlocked;
  const isDone = ({ id }: Achievement) => unlocked.includes(id);
  // Primero los conseguidos.
  const sorted = [...LIST].sort((a, b) => Number(isDone(b)) - Number(isDone(a)));
  return (
    <div className="page">
      <p>
        Llevas <strong>{unlocked.length}</strong> de {LIST.length}. Se guardan en este navegador.
      </p>
      <ul className="achievements">
        {sorted.map((achievement) => {
          const { id, title, goal, clue } = achievement;
          const done = isDone(achievement);
          const isSecret = !done && clue !== undefined;
          return (
            <li key={id} className={done ? 'done' : undefined}>
              <Trophy />
              <div>
                <strong>{isSecret ? 'Logro secreto' : title}</strong>
                <p>{isSecret ? clue : goal}</p>
              </div>
              <span>{done ? 'Conseguido' : PETS[id] ? `${pets} de ${PETS[id]}` : 'Pendiente'}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
