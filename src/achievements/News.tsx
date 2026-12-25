import { useEffect } from 'react';
import { playSound } from '../engine/audio';
import { ACHIEVEMENTS } from './list';
import { dismissNews, useAchievements } from './store';
import { Trophy } from './Trophy';

const SECONDS = 4.5;

/** Anuncia los logros de uno en uno, por encima de cualquier zona. */
export function News() {
  const id = useAchievements((state) => state.news[0]);
  useEffect(() => {
    if (!id) return;
    playSound('bell');
    const timer = setTimeout(dismissNews, SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [id]);
  const achievement = ACHIEVEMENTS.find((item) => item.id === id);
  return (
    // El hueco está siempre: los lectores de pantalla solo anuncian lo que cambia dentro.
    <div className="news" aria-live="polite">
      {achievement && (
        <p key={id}>
          <Trophy />
          <span>
            Logro conseguido <strong>{achievement.title}</strong>
          </span>
        </p>
      )}
    </div>
  );
}
