import { useSettings } from './settings';
import { SoundButton } from './SoundButton';

/** Botón de silencio con el volumen al lado. En táctil basta con los botones del móvil. */
export function SoundControls() {
  const { muted, volume, setVolume } = useSettings();
  return (
    <div className="sound">
      {!muted && (
        <input
          type="range"
          aria-label="Volumen"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(event) => setVolume(event.target.valueAsNumber)}
        />
      )}
      <SoundButton />
    </div>
  );
}
