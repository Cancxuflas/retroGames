import { useNavigation } from '../../core/useNavigation';

export const BEDROOM_ID = 'habitacion';
const COMPUTER_ID = 'ordenador';

/** `#/habitacion/ordenador` abre el ordenador, y `…/ordenador/notas`, además, ese programa. */
export const useComputerPath = () =>
  useNavigation(({ path }) => (path[1] === COMPUTER_ID ? (path[2] ?? '') : null));

export const sitDown = () => useNavigation.getState().go([BEDROOM_ID, COMPUTER_ID]);
export const PROJECTS_PATH = [BEDROOM_ID, COMPUTER_ID, 'proyectos'] as const;
export const standUp = () => useNavigation.getState().up();
/** Deja la dirección en el escritorio, sin añadir pasos al historial. */
export const forgetProgram = () => useNavigation.getState().replace([BEDROOM_ID, COMPUTER_ID]);
