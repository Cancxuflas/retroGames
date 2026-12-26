/** Contornos vistos desde arriba, en metros: el punto lleva `x`, `z` y, si quiere, su propio radio de esquina. */
export type Point = readonly [x: number, z: number];
export type Corner = readonly [x: number, z: number, radius?: number];

/** Redondea las esquinas de un polígono cerrado. */
export function roundCorners(corners: readonly Corner[], radius: number, steps = 8): Point[] {
  const count = corners.length;
  return corners.flatMap(([x, z, own = radius], i) => {
    const toward = ([tx, tz]: Corner) => {
      const length = Math.hypot(tx - x, tz - z);
      return { x: (tx - x) / length, z: (tz - z) / length, length };
    };
    const before = toward(corners[(i + count - 1) % count]!);
    const after = toward(corners[(i + 1) % count]!);
    const angle = Math.acos(Math.max(-1, Math.min(1, before.x * after.x + before.z * after.z)));
    const reach = Math.min(own / Math.tan(angle / 2), before.length / 2.01, after.length / 2.01);
    if (reach < 0.001) return [[x, z] as const];
    return Array.from({ length: steps + 1 }, (_, step) => {
      const t = step / steps;
      const a = (1 - t) ** 2 * reach;
      const b = t ** 2 * reach;
      return [x + before.x * a + after.x * b, z + before.z * a + after.z * b] as const;
    });
  });
}

/** Rectángulo de esquinas redondas centrado en el origen. */
export const roundedRect = (width: number, depth: number, radius: number, steps?: number) => {
  const x = width / 2;
  const z = depth / 2;
  return roundCorners([[-x, -z], [x, -z], [x, z], [-x, z]], radius, steps);
};

/** Agranda un contorno cerrado (o lo encoge, si `by` es negativo). */
export function grow(outline: readonly Point[], by: number): Point[] {
  const count = outline.length;
  let area = 0;
  outline.forEach(([x, z], i) => {
    const [nx, nz] = outline[(i + 1) % count]!;
    area += x * nz - nx * z;
  });
  const side = Math.sign(area) * by;
  return outline.map(([x, z], i) => {
    const [ax, az] = outline[(i + count - 1) % count]!;
    const [bx, bz] = outline[(i + 1) % count]!;
    const length = Math.hypot(bx - ax, bz - az);
    return [x + ((bz - az) / length) * side, z - ((bx - ax) / length) * side] as const;
  });
}

/** Franja de ancho constante a lo largo de un camino. */
export function ribbon(path: readonly Point[], width: number): Point[] {
  const side = (sign: number) =>
    path.map(([x, z], i) => {
      const [ax, az] = path[Math.max(0, i - 1)]!;
      const [bx, bz] = path[Math.min(path.length - 1, i + 1)]!;
      const half = (width / 2 / Math.hypot(bx - ax, bz - az)) * sign;
      return [x + (bz - az) * half, z - (bx - ax) * half] as const;
    });
  return [...side(1), ...side(-1).reverse()];
}

export function contains(outline: readonly Point[], [x, z]: Point): boolean {
  let inside = false;
  outline.forEach(([ax, az], i) => {
    const [bx, bz] = outline[(i + outline.length - 1) % outline.length]!;
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  });
  return inside;
}
