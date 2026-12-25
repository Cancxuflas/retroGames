export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Arranca y frena con suavidad; `t` va de 0 a 1. */
export const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
