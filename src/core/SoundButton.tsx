import { useSettings } from './settings';

export function SoundButton() {
  const { muted, toggleMuted } = useSettings();
  return (
    <button type="button" className="ghost" onClick={toggleMuted} aria-pressed={!muted}>
      Sonido: {muted ? 'no' : 'sí'}
    </button>
  );
}
