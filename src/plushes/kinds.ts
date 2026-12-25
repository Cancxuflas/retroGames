/** Bola de relleno: centro, en centímetros, y radio. */
export type Stuffing = readonly [x: number, y: number, z: number, radius: number];

export interface PlushKind {
  /** Se guarda en el navegador: no debe cambiar una vez publicado. */
  id: string;
  title: string;
  points: number;
  /** Cuántos hay en la máquina. */
  count: number;
  color: string;
  /** El cuerpo para la física. Quien lo dibuja usa las mismas medidas. */
  stuffing: readonly Stuffing[];
}

const pair = (x: number, y: number, z: number, r: number): Stuffing[] => [[-x, y, z, r], [x, y, z, r]];
const ring = (n: number, radius: number, r: number, at: (cos: number, sin: number) => [number, number, number]): Stuffing[] =>
  Array.from({ length: n }, (_, i) => {
    const angle = (i / n) * Math.PI * 2 + Math.PI / 2;
    return [...at(Math.cos(angle) * radius, Math.sin(angle) * radius), r];
  });

/** Los personajes de los juegos y, claro, Derek. */
export const PLUSHES = [
  {
    id: 'derek',
    title: 'Derek',
    points: 1500,
    count: 2,
    color: '#1b191c',
    stuffing: [[0, -3, 0, 5], [0, 5, 0.8, 4.9], ...pair(3.1, 9, 0.2, 1.7), ...pair(2.6, -6.6, 4, 2.1), ...pair(4.3, -6.3, 0.6, 2.4), [0, -5.4, -5.4, 1.8]],
  },
  {
    id: 'robot',
    title: 'Tragapilas',
    points: 500,
    count: 3,
    color: '#f0842c',
    stuffing: [[0, -3.4, 0, 4.7], [0, 4.6, 0, 5.4], ...pair(5.8, -2.6, 0.6, 2), ...pair(2.7, -8, 0.8, 2.5), [0, 11.6, 0, 1.5]],
  },
  {
    id: 'serpiente',
    title: 'Culebrón',
    points: 600,
    count: 3,
    color: '#49b86a',
    stuffing: [...ring(6, 5.2, 3, (c, s) => [c, -4, s]), ...ring(3, 2.6, 3, (c, s) => [c, 0.6, s]), [0, 4.6, 1.6, 3], [0, 7.2, 3.4, 3.5]],
  },
  {
    id: 'alien',
    title: 'Enjambrito',
    points: 900,
    count: 3,
    color: '#9a63e0',
    stuffing: [[0, 1.6, 0, 6.2], ...pair(4.6, -5, 2, 2.1), ...pair(1.7, -5.6, 3.6, 2.1), ...pair(3, -5.2, -3, 2.1), ...pair(3.6, 8.6, 0, 1.5)],
  },
  {
    id: 'toro',
    title: 'Gran Toro',
    points: 700,
    count: 3,
    color: '#a5613a',
    stuffing: [[0, -3, 0, 5.1], [0, 4.8, 0.4, 4.7], [0, 3.6, 4.4, 2.7], ...pair(5.2, 8.4, 0.2, 1.4), ...pair(5.3, -1.6, 1.8, 2.1), ...pair(3.1, -7.2, 2.4, 2.5)],
  },
  {
    id: 'estrella',
    title: 'Nova',
    points: 1200,
    count: 3,
    color: '#f6c945',
    stuffing: [[0, 0, 0, 4.4], ...ring(5, 5, 2.7, (c, s) => [c, s, 0]), ...ring(5, 7.4, 1.6, (c, s) => [c, s, 0])],
  },
] as const satisfies readonly PlushKind[];

export type PlushId = (typeof PLUSHES)[number]['id'];
export const plushById = (id: PlushId): PlushKind => PLUSHES.find((kind) => kind.id === id)!;
