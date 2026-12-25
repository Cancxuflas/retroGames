import { useSettings } from '../../../../core/settings';
import { useDesktop } from '../store';
import { Wallpaper } from '../Wallpaper';
import { WALLPAPERS } from '../wallpapers';

export default function Settings() {
  const { muted, volume, toggleMuted, setVolume } = useSettings();
  const { wallpaper, setWallpaper } = useDesktop();
  return (
    <div className="page">
      <h3>Sonido</h3>
      <label className="row">
        <input type="checkbox" checked={!muted} onChange={toggleMuted} />
        Activado en toda la web
      </label>
      <label className="row">
        Nivel
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          disabled={muted}
          onChange={(event) => setVolume(event.target.valueAsNumber)}
        />
      </label>
      <fieldset>
        <legend>Fondo de escritorio</legend>
        <div className="wallpapers">
          {WALLPAPERS.map(({ id, title }) => (
            <label key={id}>
              <input type="radio" name="fondo" checked={wallpaper === id} onChange={() => setWallpaper(id)} />
              <Wallpaper id={id} />
              {title}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
