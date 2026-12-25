import type { Direction } from '../engine/types';

/** Mitad izquierda del laberinto; la derecha es su reflejo. */
const HALF = [
  '##########',
  '#........#',
  '#.##.###.#',
  '#o##.###.#',
  '#.........',
  '#.##.#.###',
  '#....#...#',
  '####.### #',
  '####.#    ',
  '####.# ##-',
  '    .  #  ',
  '####.# ###',
  '####.#    ',
  '####.# ###',
  '#........#',
  '#.##.###.#',
  '#o.#......',
  '##.#.#.###',
  '#....#...#',
  '#.######.#',
  '#.........',
  '##########',
];

export const MAZE = HALF.map((row) => row + [...row.slice(0, -1)].reverse().join(''));
export const MAZE_COLS = MAZE[0]!.length;
export const MAZE_ROWS = MAZE.length;

export const PLAYER_START = { x: 9, y: 16 };
export const DEN = { x: 9, y: 10 };

export interface Tile {
  x: number;
  y: number;
}

export const DIRECTIONS: readonly Direction[] = ['up', 'left', 'down', 'right'];
export const VECTOR: Record<Direction, Tile> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
export const REVERSE: Record<Direction, Direction> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

/** Casilla vecina; los bordes laterales se conectan por el túnel. */
export function neighbour(tile: Tile, direction: Direction): Tile {
  const { x, y } = VECTOR[direction];
  return { x: (tile.x + x + MAZE_COLS) % MAZE_COLS, y: tile.y + y };
}

export function isOpen({ x, y }: Tile, throughDoor = false): boolean {
  const char = MAZE[y]?.[x];
  return char !== undefined && char !== '#' && (char !== '-' || throughDoor);
}

/**
 * Primera dirección del camino más corto hasta una casilla que cumpla `isGoal`,
 * o null si no hay ninguna alcanzable (búsqueda en anchura).
 */
export function firstStepTo(
  from: Tile,
  isGoal: (tile: Tile) => boolean,
  options: { throughDoor?: boolean; avoid?: (tile: Tile) => boolean } = {},
): Direction | null {
  const key = (t: Tile) => t.y * MAZE_COLS + t.x;
  const seen = new Set([key(from)]);
  let frontier: { tile: Tile; first: Direction | null }[] = [{ tile: from, first: null }];
  while (frontier.length > 0) {
    const next: typeof frontier = [];
    for (const { tile, first } of frontier) {
      for (const direction of DIRECTIONS) {
        const target = neighbour(tile, direction);
        if (!isOpen(target, options.throughDoor) || seen.has(key(target))) continue;
        if (options.avoid?.(target)) continue;
        seen.add(key(target));
        const step = first ?? direction;
        if (isGoal(target)) return step;
        next.push({ tile: target, first: step });
      }
    }
    frontier = next;
  }
  return null;
}
