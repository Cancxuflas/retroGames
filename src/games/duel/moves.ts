export type MoveId =
  | 'punch'
  | 'heavy'
  | 'kick'
  | 'crouchPunch'
  | 'sweep'
  | 'airPunch'
  | 'airKick'
  | 'throw'
  | 'shot'
  | 'rising'
  | 'rush'
  | 'super';

/** Datos de un golpe. Los tiempos van en fotogramas (60 por segundo). */
export interface Move {
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  /** Fotogramas que el rival tarda en reaccionar si lo recibe o si lo bloquea. */
  hitStun: number;
  blockStun: number;
  push: number;
  /** Alcance desde el centro del luchador y altura del golpe sobre el suelo. */
  reach: number;
  bottom: number;
  top: number;
  /** `low` se cubre agachado, `high` de pie, `mid` de las dos formas; `none` no se cubre. */
  guard: 'low' | 'mid' | 'high' | 'none';
  knockdown?: boolean;
  special?: boolean;
  hits?: number;
}

export const MOVES: Record<MoveId, Move> = {
  punch: { startup: 4, active: 4, recovery: 8, damage: 5, hitStun: 17, blockStun: 11, push: 3.4, reach: 66, bottom: 88, top: 122, guard: 'mid' },
  heavy: { startup: 9, active: 5, recovery: 17, damage: 11, hitStun: 24, blockStun: 15, push: 6, reach: 80, bottom: 78, top: 118, guard: 'mid' },
  kick: { startup: 7, active: 5, recovery: 14, damage: 8, hitStun: 20, blockStun: 13, push: 5, reach: 88, bottom: 62, top: 108, guard: 'mid' },
  crouchPunch: { startup: 5, active: 4, recovery: 8, damage: 5, hitStun: 16, blockStun: 10, push: 3.4, reach: 66, bottom: 44, top: 76, guard: 'mid' },
  sweep: { startup: 8, active: 5, recovery: 21, damage: 8, hitStun: 0, blockStun: 13, push: 3, reach: 86, bottom: 0, top: 26, guard: 'low', knockdown: true },
  airPunch: { startup: 5, active: 12, recovery: 8, damage: 7, hitStun: 21, blockStun: 13, push: 4, reach: 58, bottom: 20, top: 84, guard: 'high' },
  airKick: { startup: 6, active: 14, recovery: 8, damage: 9, hitStun: 23, blockStun: 14, push: 5, reach: 72, bottom: 14, top: 66, guard: 'high' },
  throw: { startup: 4, active: 2, recovery: 26, damage: 14, hitStun: 0, blockStun: 0, push: 7, reach: 62, bottom: 40, top: 110, guard: 'none', knockdown: true },
  shot: { startup: 14, active: 2, recovery: 24, damage: 9, hitStun: 22, blockStun: 15, push: 5, reach: 0, bottom: 0, top: 0, guard: 'mid', special: true },
  rising: { startup: 4, active: 16, recovery: 20, damage: 14, hitStun: 0, blockStun: 17, push: 4, reach: 56, bottom: 50, top: 168, guard: 'mid', knockdown: true, special: true },
  rush: { startup: 11, active: 18, recovery: 15, damage: 12, hitStun: 0, blockStun: 16, push: 5, reach: 74, bottom: 50, top: 108, guard: 'mid', knockdown: true, special: true },
  super: { startup: 12, active: 44, recovery: 24, damage: 7, hitStun: 24, blockStun: 16, push: 1.2, reach: 92, bottom: 30, top: 130, guard: 'mid', special: true, hits: 5 },
};

export const moveLength = (move: Move) => move.startup + move.active + move.recovery;
