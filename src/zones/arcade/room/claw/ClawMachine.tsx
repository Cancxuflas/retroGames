import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useRef } from 'react';
import { MathUtils, type Texture } from 'three';
import { useDisposable } from '../../../../core/useDisposable';
import { live } from '../../../../engine/live';
import { STEP } from '../../../../engine/types';
import { Claw } from '../../../../games/claw/claw';
import { selectGame } from '../../route';
import { useArcade } from '../../store';
import { CLAW_POSE, INNER_LAYER, type MachineSpot } from '../layout';
import { ClawModel } from './ClawModel';

const demo = () => new Claw({ random: Math.random, play: () => {} }, true);

/** La Zarpa: como en el pinball, la partida ocurre dentro de este mismo mueble. */
export function ClawMachine({ spot, env }: { spot: MachineSpot; env: Texture }) {
  const camera = useThree((state) => state.camera);
  const model = useDisposable(() => new ClawModel(env), [env]);
  useLayoutEffect(() => {
    camera.layers.enable(INNER_LAYER);
    return () => camera.layers.disable(INNER_LAYER);
  }, [camera]);

  const attract = useRef<Claw | null>(null);
  const clock = useRef({ steps: 0, over: 0 });
  const glow = useRef(0);

  useFrame((_, delta) => {
    const playing = live.game instanceof Claw ? live.game : null;
    const { highlighted, view, gameId } = useArcade.getState();
    if (view === 'play' && !playing) return;
    if (gameId === spot.game) model.refine();
    const elapsed = Math.min(delta, 0.1);
    const time = clock.current;
    attract.current ??= demo();
    const game = playing ?? attract.current;
    if (!playing) {
      for (time.steps += elapsed; time.steps >= STEP; time.steps -= STEP) game.update(STEP, game.autopilot());
      if (game.isOver && (time.over += elapsed) > 3) {
        attract.current = null;
        time.over = 0;
      }
    }
    glow.current = MathUtils.damp(glow.current, highlighted === spot.key ? 1 : 0, 9, delta);
    model.update(game, elapsed, glow.current);
  });

  const { highlight } = useArcade.getState();
  return (
    <group position={spot.position}>
      <primitive object={model.group} scale={CLAW_POSE.scale} position={[0, CLAW_POSE.height, 0]} />
      <mesh
        visible={false}
        position={[0, 1.08, 0.05]}
        onClick={(event) => {
          event.stopPropagation();
          if (event.delta <= 8) selectGame('claw');
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          highlight(spot.key);
        }}
        onPointerOut={() => highlight(null)}
      >
        <boxGeometry args={[0.8, 2.16, 0.92]} />
      </mesh>
    </group>
  );
}
