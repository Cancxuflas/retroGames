export type Paint = (ctx: CanvasRenderingContext2D) => void;

/** Capa dibujada una sola vez y reutilizada en cada fotograma. */
export function createLayer(width: number, height: number, paint: Paint): HTMLCanvasElement {
  // Al doble de resolución para que siga nítida en pantallas densas.
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * 2);
  canvas.height = Math.ceil(height * 2);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  paint(ctx);
  return canvas;
}

/** Ruido repetible: el decorado sale igual en cada partida. */
export function noise(seed: number): number {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}
