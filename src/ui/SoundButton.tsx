import { useArcade } from '../store';

export function SoundButton() {
  const muted = useArcade((state) => state.muted);
  const toggle = useArcade((state) => state.toggleMuted);
  return (
    <button type="button" className="ghost" onClick={toggle} aria-pressed={!muted}>
      Sonido: {muted ? 'no' : 'sí'}
    </button>
  );
}
