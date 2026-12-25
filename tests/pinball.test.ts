import { describe, expect, it } from 'vitest';
import type { SoundName } from '../src/engine/types';
import { DISPLAY } from '../src/games/dotMatrix';
import { composeDisplay } from '../src/games/pinball/display';
import { GRAVITY, Physics } from '../src/games/pinball/physics';
import { Pinball } from '../src/games/pinball/pinball';
import { MISSIONS, Rules } from '../src/games/pinball/rules';
import { BALL_RADIUS, FLIPPER_PIVOTS, PLUNGER, RAILS, TABLE } from '../src/games/pinball/table';
import { context, input, run, seeded } from './helpers';

const STEP = 1 / 60;

function rules() {
  const calls = { multiball: 0, drops: 0, sounds: [] as SoundName[] };
  const game = new Rules({
    play: (sound) => calls.sounds.push(sound),
    resetDrops: () => calls.drops++,
    startMultiball: () => calls.multiball++,
    flash: () => {},
  });
  game.startBall(seeded(1));
  game.skillLane = null;
  return { game, calls };
}

describe('física del pinball', () => {
  it('acelera la bola como un tablero inclinado de verdad', () => {
    expect(GRAVITY).toBeGreaterThan(25);
    expect(GRAVITY).toBeLessThan(40);
    const physics = new Physics();
    const ball = physics.addBall(9.25, 20);
    for (let i = 0; i < 12; i++) physics.step(STEP, 0);
    expect(ball.vy).toBeCloseTo(-GRAVITY * 0.2, 0);
  });

  it('atrapa la bola con la pala levantada y la dispara al golpear', () => {
    const physics = new Physics();
    const [left] = physics.flippers;
    left.pressed = true;
    for (let i = 0; i < 20; i++) physics.step(STEP, 0);
    const ball = physics.addBall(4.4, 9.2);
    for (let i = 0; i < 180; i++) physics.step(STEP, 0);
    expect(Math.hypot(ball.vx, ball.vy)).toBeLessThan(1);
    expect(Math.abs(ball.x - FLIPPER_PIVOTS[0][0])).toBeLessThan(1);

    left.pressed = false;
    for (let i = 0; i < 40; i++) physics.step(STEP, 0);
    left.pressed = true;
    let fastest = 0;
    for (let i = 0; i < 20; i++) {
      physics.step(STEP, 0);
      fastest = Math.max(fastest, ball.vy);
    }
    expect(fastest).toBeGreaterThan(50);
  });

  it('nunca deja escapar la bola, ni a la velocidad máxima', () => {
    const random = seeded(5);
    const physics = new Physics();
    for (let shot = 0; shot < 150; shot++) {
      physics.balls = [];
      const ball = physics.addBall(4 + random() * 10, 16 + random() * 4);
      const angle = random() * Math.PI * 2;
      ball.vx = Math.cos(angle) * 190;
      ball.vy = Math.sin(angle) * 190;
      for (let i = 0; i < 60; i++) physics.step(STEP, 0);
      expect(ball.x).toBeGreaterThan(0);
      expect(ball.x).toBeLessThan(TABLE.width);
      expect(ball.y).toBeLessThan(TABLE.length - BALL_RADIUS);
    }
  });

  it('completa la rampa con fuerza y vuelve atrás sin ella', () => {
    const shoot = (speed: number) => {
      const physics = new Physics();
      const ball = physics.addBall(RAILS[0].points[0]![0], 22.8);
      ball.vy = speed;
      for (let i = 0; i < 240; i++) {
        physics.step(STEP, 0);
        const end = physics.events.find(({ type }) => type === 'rampDone' || type === 'rampBack');
        if (end) return end.type;
      }
      return null;
    };
    expect(shoot(70)).toBe('rampDone');
    expect(shoot(30)).toBe('rampBack');
  });

  it('conserva el impulso cuando chocan dos bolas', () => {
    const physics = new Physics();
    const a = physics.addBall(8, 18);
    const b = physics.addBall(9.2, 18);
    a.vx = 40;
    physics.step(STEP, 0);
    expect(b.vx).toBeGreaterThan(30);
    expect(a.vx + b.vx).toBeCloseTo(40, 0);
  });
});

describe('reglas del pinball', () => {
  it('suma puntos con los rebotes y los multiplica con las dianas moradas', () => {
    const { game } = rules();
    game.bumper();
    expect(game.score).toBe(500);
    game.stand(0);
    game.stand(1);
    expect(game.fieldMultiplier).toBe(2);
    const before = game.score;
    game.bumper();
    expect(game.score - before).toBe(1000);
    game.stand(0);
    game.stand(1);
    expect(game.fieldMultiplier).toBe(3);
    game.update(30);
    expect(game.fieldMultiplier).toBe(1);
  });

  it('sube el multiplicador del bonus al completar N-O-V-A', () => {
    const { game } = rules();
    for (let i = 0; i < 4; i++) game.novaLane(i);
    expect(game.bonusMultiplier).toBe(2);
    expect(game.nova).toEqual([false, false, false, false]);
    const { score, bonus } = game;
    expect(game.collectBonus()).toBe(bonus * 2);
    expect(game.score).toBe(score + bonus * 2);
  });

  it('mueve las letras encendidas con las palas', () => {
    const { game } = rules();
    game.novaLane(0);
    game.rotateNova(1);
    expect(game.nova).toEqual([false, true, false, false]);
  });

  it('premia los combos de rampas y órbitas seguidas', () => {
    const { game } = rules();
    game.ramp(0);
    expect(game.score).toBe(5000);
    game.ramp(1);
    expect(game.score).toBe(15_000);
    game.update(6);
    expect(game.combo).toBe(0);
  });

  it('llega a la multibola con dos bloqueos y reparte jackpots', () => {
    const { game, calls } = rules();
    for (let lock = 0; lock < 2; lock++) {
      for (let i = 0; i < 3; i++) game.drop();
      expect(game.lockLit).toBe(true);
      game.saucer();
    }
    expect(calls).toMatchObject({ multiball: 1, drops: 2 });
    expect(game.jackpots).toEqual([true, true]);
    const before = game.score;
    game.ramp(0);
    game.ramp(1);
    expect(game.score - before).toBe(100_000);
    expect(game.superJackpot).toBe(true);
    game.saucer();
    expect(game.score - before).toBe(250_000);
  });

  it('completa y falla misiones', () => {
    const { game } = rules();
    game.saucer();
    expect(game.mission).toBe(0);
    for (let i = 0; i < MISSIONS[0].goal; i++) game.bumper();
    expect(game.missionsDone[0]).toBe(true);
    game.saucer();
    expect(game.mission).toBe(1);
    game.update(MISSIONS[1].seconds + 1);
    expect(game.mission).toBeNull();
    expect(game.missionsDone[1]).toBe(false);
  });
});

describe('partida de pinball', () => {
  it('lanza más lejos cuanto más se tira del muelle', () => {
    const height = (frames: number) => {
      const game = new Pinball(context(3));
      for (let i = 0; i < 20; i++) game.update(STEP, input());
      for (let i = 0; i < frames; i++) game.update(STEP, input({ action: true }));
      let top = 0;
      for (let i = 0; i < 120; i++) {
        game.update(STEP, input());
        for (const ball of game.physics.balls) top = Math.max(top, ball.y);
      }
      return top;
    };
    expect(height(4)).toBeLessThan(height(20));
    expect(height(60)).toBeGreaterThan(38);
  });

  it('salva la bola que se pierde nada más sacar', () => {
    const game = new Pinball(context(2));
    game.physics.balls = [];
    const lost = game.physics.addBall(9.25, 1);
    lost.vy = -20;
    run(game, 0.5);
    expect(game.ball).toBe(1);
    expect(game.phase).toBe('play');
    run(game, 2);
    expect(game.physics.balls.length).toBe(1);
  });

  it('apaga las palas si se empuja la mesa demasiado', () => {
    const game = new Pinball(context(2));
    for (let i = 0; i < 4; i++) game.update(STEP, input({ tapped: ['alt'] }));
    expect(game.tilted).toBe(true);
    game.update(STEP, input({ left: true }));
    expect(game.physics.flippers[0].pressed).toBe(false);
  });

  it('termina tras tres bolas y la bola nunca sale de la mesa', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const game = new Pinball(context(seed));
      let outside = 0;
      run(game, 900, () => {
        for (const { x, y } of game.physics.balls) {
          if (x < 0 || x > TABLE.width || y > TABLE.length) outside++;
        }
        return game.autopilot();
      });
      expect(outside).toBe(0);
      expect(game.isOver).toBe(true);
      expect(game.score).toBeGreaterThan(10_000);
      expect(composeDisplay(game).length).toBe(DISPLAY.columns * DISPLAY.rows);
    }
  });

  it('espera en el lanzador hasta que el jugador tira', () => {
    const game = new Pinball(context(1));
    run(game, 5);
    expect(game.physics.waiting?.x).toBeCloseTo(PLUNGER.x, 1);
  });
});
