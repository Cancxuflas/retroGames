import { describe, expect, it } from 'vitest';
import { Breaker } from '../src/games/breaker';
import { DIRECTIONS, isOpen, MAZE, neighbour, PLAYER_START, type Tile } from '../src/games/maze';
import { Muncher } from '../src/games/muncher';
import { GAMES } from '../src/games/registry';
import { Serpent } from '../src/games/serpent';
import { Swarm } from '../src/games/swarm';
import { context, input, run } from './helpers';

describe('todos los juegos', () => {
  it.each(GAMES.map((g) => [g.title, g] as const))('%s: el piloto automático puntúa', (_, info) => {
    for (let seed = 1; seed <= 5; seed++) {
      const game = info.create(context(seed));
      run(game, 60, () => game.autopilot());
      expect(game.score).toBeGreaterThan(100);
    }
  });
});

describe('Culebrón', () => {
  it('crece y puntúa al comer', () => {
    const game = new Serpent(context());
    game.food = { x: 8, y: 12 };
    run(game, 0.5);
    expect(game.score).toBe(10);
    expect(game.body).toHaveLength(5);
  });

  it('no puede girar sobre sí misma', () => {
    const game = new Serpent(context());
    game.update(0.2, input({ pressed: 'left' }));
    expect(game.direction).toBe('right');
    expect(game.isOver).toBe(false);
  });

  it('termina al chocar con la pared', () => {
    const game = new Serpent(context());
    game.food = { x: 0, y: 0 };
    run(game, 5);
    expect(game.isOver).toBe(true);
  });
});

describe('Rompemuros', () => {
  it('la bola espera hasta sacar', () => {
    const game = new Breaker(context());
    run(game, 1);
    expect(game.serving).toBe(true);
    game.update(1 / 60, input({ action: true }));
    expect(game.serving).toBe(false);
  });

  it('perder la bola quita una vida y vuelve a sacar', () => {
    const game = new Breaker(context());
    game.update(1 / 60, input({ action: true }));
    game.balls = [{ x: 20, y: 700, vx: 0, vy: 100 }];
    game.update(1 / 60, input());
    expect(game.lives).toBe(2);
    expect(game.serving).toBe(true);
  });

  it('romper el último ladrillo sube de nivel', () => {
    const game = new Breaker(context());
    game.update(1 / 60, input({ action: true }));
    const brick = game.bricks[0]!;
    game.bricks = [brick];
    game.balls = [{ x: brick.x + 20, y: brick.y + 30, vx: 0, vy: -300 }];
    run(game, 0.2);
    expect(game.level).toBe(2);
    expect(game.bricks.length).toBeGreaterThan(1);
  });
});

describe('Enjambre', () => {
  it('un disparo certero elimina un enemigo', () => {
    const game = new Swarm(context());
    const target = game.aliens.at(-1)!;
    const before = game.aliens.length;
    game.shots = [{ x: target.x, y: target.y, vx: 0, vy: 0 }];
    game.update(1 / 60, input());
    expect(game.aliens).toHaveLength(before - 1);
    expect(game.score).toBe(20);
  });

  it('una bomba quita una sola vida gracias al escudo', () => {
    const game = new Swarm(context());
    for (let i = 0; i < 2; i++) {
      game.bombs = [{ x: game.shipX, y: 590, vx: 0, vy: 0 }];
      game.update(1 / 60, input());
    }
    expect(game.lives).toBe(2);
  });
});

describe('Tragapilas', () => {
  it('todos los puntos son alcanzables y no hay callejones sin salida', () => {
    const seen = new Set<string>();
    const pending: Tile[] = [PLAYER_START];
    while (pending.length > 0) {
      const tile = pending.pop()!;
      const key = `${tile.x},${tile.y}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const exits = DIRECTIONS.map((d) => neighbour(tile, d)).filter((t) => isOpen(t));
      expect(exits.length, `salidas en ${key}`).toBeGreaterThan(1);
      pending.push(...exits);
    }
    MAZE.forEach((row, y) =>
      [...row].forEach((char, x) => {
        if (char === '.' || char === 'o') expect(seen.has(`${x},${y}`), `${x},${y}`).toBe(true);
      }),
    );
  });

  it('una pila asusta a los robots', () => {
    const game = new Muncher(context());
    run(game, 1.5);
    game.player = { tile: { x: 1, y: 4 }, direction: 'up', progress: 0.99 };
    run(game, 0.05);
    expect(game.robots.every((robot) => robot.scared)).toBe(true);
  });

  it('tocar un robot quita una vida', () => {
    const game = new Muncher(context());
    run(game, 1.5);
    game.robots[0]!.tile = game.player.tile;
    game.robots[0]!.state = 'roaming';
    game.robots[0]!.direction = null;
    game.robots[0]!.progress = 0;
    game.update(1 / 60, input());
    expect(game.lives).toBe(2);
  });
});
