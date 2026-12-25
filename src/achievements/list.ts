export interface Achievement {
  /** Se guarda en el navegador: no debe cambiar una vez publicado. */
  id: string;
  title: string;
  /** Cómo se consigue. */
  goal: string;
  /** Mientras no se consigue, solo se enseña esta pista. */
  clue?: string;
}

export const FRIEND_PETS = 10;
export const FAVORITE_PETS = 50;
export const PINBALL_GOAL = 1_000_000;

/** Para añadir un logro: descríbelo aquí y llama a `unlock` donde se consiga. */
export const ACHIEVEMENTS = [
  { id: 'moneda', title: 'Primera moneda', goal: 'Termina una partida en la sala recreativa.' },
  { id: 'superacion', title: 'Contra ti', goal: 'Supera uno de tus récords.' },
  { id: 'maquinas', title: 'Todas las máquinas', goal: 'Puntúa en todos los juegos.' },
  { id: 'torneo', title: 'Campeón de Duelo Neón', goal: 'Gana el torneo, jefe final incluido.' },
  { id: 'carrera', title: 'Primero en meta', goal: 'Gana la carrera de Ruta Neón.' },
  { id: 'millon', title: 'El millón', goal: 'Consigue un millón de puntos en Pinball Nova.' },
  { id: 'peluche', title: 'Buena zarpa', goal: 'Saca un peluche de La Zarpa.' },
  { id: 'coleccion', title: 'Colección completa', goal: 'Consigue los seis peluches distintos.' },
  { id: 'paseo', title: 'De puerta en puerta', goal: 'Visita todas las zonas abiertas.' },
  { id: 'oscuras', title: 'A oscuras', goal: 'Apaga todas las luces de la habitación.' },
  { id: 'cotilla', title: 'Cotilla', goal: 'Abre todos los programas del ordenador.' },
  { id: 'amigo', title: 'Amigo de Derek', goal: `Acarícialo ${FRIEND_PETS} veces.` },
  { id: 'favorito', title: 'Su humano favorito', goal: `Acarícialo ${FAVORITE_PETS} veces.` },
  { id: 'dedicatoria', title: 'Dedicatoria', goal: 'Escribe el nombre de Derek en una nota.', clue: 'A cierto gato le gustaría salir en tus notas.' },
] as const satisfies readonly Achievement[];

export type AchievementId = (typeof ACHIEVEMENTS)[number]['id'];
