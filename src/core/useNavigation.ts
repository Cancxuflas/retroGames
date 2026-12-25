import { createNavigation } from './navigation';

/** Navegación de la página, compartida por todas las zonas. */
export const useNavigation = createNavigation(window);
