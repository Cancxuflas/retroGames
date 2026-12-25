import { unlock } from '../../achievements/store';
import { playSound } from '../../engine/audio';
import { COMPUTER, LAMP, SWITCH } from './layout';
import { sitDown } from './route';
import { type Lights, useBedroom } from './store';

export interface RoomObject {
  id: string;
  title: string;
  /** Qué pasará al usarlo. */
  hint: (lights: Lights) => string;
  /** Solo en los que se encienden y apagan. */
  isOn?: (lights: Lights) => boolean;
  use: () => void;
  marker: readonly [number, number, number];
}

function toggle(light: keyof Lights) {
  playSound('switch');
  useBedroom.setState((state) => ({ [light]: !state[light] }));
  const { ceiling, lamp } = useBedroom.getState();
  if (!ceiling && !lamp) unlock('oscuras');
}

/** Para añadir un objeto: regístralo aquí y dale su modelo en `models.tsx`. */
export const OBJECTS: readonly RoomObject[] = [
  {
    id: 'lampara',
    title: 'Lámpara',
    hint: ({ lamp }) => (lamp ? 'Apagar' : 'Encender'),
    isOn: ({ lamp }) => lamp,
    use: () => toggle('lamp'),
    marker: [LAMP[0], LAMP[1] + 0.72, LAMP[2]],
  },
  {
    id: 'interruptor',
    title: 'Luz del techo',
    hint: ({ ceiling }) => (ceiling ? 'Apagar' : 'Encender'),
    isOn: ({ ceiling }) => ceiling,
    use: () => toggle('ceiling'),
    marker: [SWITCH[0] + 0.06, SWITCH[1] + 0.2, SWITCH[2]],
  },
  {
    id: 'ordenador',
    title: 'Ordenador',
    hint: () => 'Sentarse a usarlo',
    use: sitDown,
    marker: [COMPUTER[0], COMPUTER[1] + 0.72, COMPUTER[2]],
  },
];
