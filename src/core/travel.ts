import { useStage } from './stage';
import { useNavigation } from './useNavigation';

/** Lo que tarda en cerrarse el telón; igual que en los estilos. */
const VEIL_MS = 250;

/** Echa el telón y, cuando ya no se ve nada, cambia de sitio. */
function behindVeil(move: () => void) {
  const { covered, status } = useStage.getState();
  if (covered) return;
  if (status === 'failed') {
    move();
    return;
  }
  const { path } = useNavigation.getState();
  useStage.setState({ covered: true });
  setTimeout(() => {
    // Si entretanto se ha usado el botón Atrás, ya no hay que moverse.
    if (useNavigation.getState().path === path) move();
    else useStage.setState({ covered: false });
  }, VEIL_MS);
}

/** Entra en una zona o, dándole más pasos, directamente en algo de dentro. */
export const enterZone = (...path: string[]) => behindVeil(() => useNavigation.getState().go(path));
export const exitZone = () => behindVeil(() => useNavigation.getState().up());
