export const GITHUB_USER = 'Cancxuflas';

/**
 * Forma de enseñar un proyecto en marcha. Hoy solo se usa `tab`; las demás están previstas.
 * Ojo con `frame`: los proyectos de GitHub Pages comparten origen con esta web, así que nunca
 * deben combinar `allow-scripts` y `allow-same-origin`, o podrían leer sus datos.
 */
export type Demo =
  | { kind: 'tab'; url: string }
  | { kind: 'frame'; url: string; sandbox: string }
  | { kind: 'video'; url: string; poster?: string };

export interface ProjectEntry {
  /** Nombre del repositorio en GitHub. */
  repo: string;
  title: string;
  /** Si falta, se usa la descripción del repositorio. */
  summary?: string;
  highlights?: readonly string[];
  stack?: readonly string[];
  /** Sale el primero y con distintivo. */
  featured?: boolean;
  demo?: Demo;
}

/** Proyectos que se enseñan. Un repositorio que no esté aquí no aparece, aunque sea público. */
export const PROJECTS: readonly ProjectEntry[] = [
  {
    repo: 'devown',
    title: 'Devown',
    summary:
      'Plataforma web y Android para que los profesionales encuentren con quién trabajar: publican una oportunidad, forman equipo con condiciones acordadas y colaboran en un espacio compartido. Es mi proyecto final de DAM y lo he hecho en solitario.',
    highlights: [
      'Chat en tiempo real por WebSocket, tareas, entregas y valoraciones al terminar.',
      'Acuerdos con versiones: nadie entra en un proyecto sin aceptar sus condiciones, y cada cambio conserva el anterior.',
      'Permisos comprobados en la API, contraseñas con BCrypt y sesiones que se renuevan con rotación.',
      'Pruebas del recorrido completo, los permisos y el chat.',
    ],
    stack: ['Java 21', 'Spring Boot', 'MongoDB', 'Angular', 'Ionic', 'Capacitor'],
    featured: true,
  },
];
