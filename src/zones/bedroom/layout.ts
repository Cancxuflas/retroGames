/** Habitación en metros: el centro del suelo es el origen y la pared del fondo está en -z. */
export const ROOM = { width: 6.4, depth: 5.2, height: 2.9 } as const;
export const BACK = -ROOM.depth / 2;
export const LEFT = -ROOM.width / 2;

/** Hueco de la ventana, en la pared del fondo. */
export const WINDOW = { left: -0.95, right: 0.75, bottom: 0.95, top: 2.35 } as const;

export const LAMP = [-1.3, 0.55, BACK + 0.38] as const;
export const SWITCH = [LEFT + 0.02, 1.2, 0.72] as const;
export const COMPUTER = [2.05, 0.76, BACK + 0.36] as const;
export const CEILING_LAMP = [1.15, 2.3, 0.7] as const;
