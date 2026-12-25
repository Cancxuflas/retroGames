import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useRef } from 'react';
import {
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  ExtrudeGeometry,
  type Group,
  MathUtils,
  type MeshBasicMaterial,
  Shape,
  SRGBColorSpace,
  type Texture,
} from 'three';
import { build, type Model } from '../../../../core/Model';
import { useDisposable } from '../../../../core/useDisposable';
import { live } from '../../../../engine/live';
import { STEP } from '../../../../engine/types';
import { DISPLAY_SCREEN } from '../../../../games/dotMatrix';
import { drawDisplay } from '../../../../games/pinball/display';
import { Pinball } from '../../../../games/pinball/pinball';
import { TABLE } from '../../../../games/pinball/table';
import { selectGame } from '../../route';
import { useArcade } from '../../store';
import { INNER_LAYER, type MachineSpot, TABLE_POSE } from '../layout';
import { glassMaterial, TableModel } from './TableModel';
import { glassTexture, novaBackglass } from './textures';

const { width: W, length: L } = TABLE;
const SIDE = 1.1;
const DISPLAY_FRAME = 1 / 20;
const demo = () => new Pinball({ random: Math.random, play: () => {} });

/** Lateral del mueble: más alto por el fondo, como los de verdad. */
function sidePanel(): BufferGeometry {
  const shape = new Shape();
  for (const [y, z] of [[-1.1, -9], [L + 1.1, -9], [L + 1.1, 5.2], [-1.1, 2.3]] as const) {
    shape.lineTo(y, z);
  }
  // La forma nace en su primer punto, no en el origen.
  shape.curves.shift();
  return new ExtrudeGeometry(shape, { depth: SIDE, bevelEnabled: false })
    .rotateY(Math.PI / 2)
    .rotateX(Math.PI / 2);
}

/** Mueble que rodea la mesa, en pulgadas y con los ejes de la mesa. */
function paintBody(m: Model) {
  const width = W + SIDE * 2;
  for (const x of [-SIDE, W]) m.add(sidePanel(), '#2a1158', [x, 0, 0]);
  m.add(new BoxGeometry(width, 1.1, 11.2), '#2a1158', [W / 2, -0.55, -3.4]);
  m.add(new BoxGeometry(width, 1.1, 14), '#160a30', [W / 2, L + 0.55, -2]);
  m.add(new BoxGeometry(W, L, 0.6), '#160a30', [W / 2, L / 2, -8.6]);
  // Barra de cierre
  m.add(new BoxGeometry(width + 0.3, 1.6, 0.5), '#d8d4ea', [W / 2, -0.55, 2.35]);
}

/** Tubo de neón del frontal y botones de las palas. */
function paintTrim(m: Model) {
  m.add(new BoxGeometry(W + SIDE * 2, 0.12, 0.5), '#ff3d9a', [W / 2, -1.18, -7.6]);
  for (const x of [-SIDE - 0.15, W + SIDE + 0.15]) {
    m.add(new CylinderGeometry(0.5, 0.5, 0.35, 20), '#ff8a1f', [x, 2.6, 0.6], [0, 0, Math.PI / 2]);
  }
}

/** Cabezal y patas, en metros. */
function paintStand(m: Model) {
  m.add(new BoxGeometry(0.82, 0.76, 0.2), '#1a0d38', [0, 1.55, -0.62]);
  for (const x of [-0.31, 0.31]) for (const z of [-0.5, 0.74]) m.add(new BoxGeometry(0.05, 0.74, 0.05), '#c9c4e0', [x, 0.36, z]);
}

function canvasTexture(canvas: HTMLCanvasElement) {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Pinball Nova: la partida ocurre sobre este mismo mueble, tanto de demostración como al jugar. */
export function NovaMachine({ spot, env }: { spot: MachineSpot; env: Texture }) {
  const renderer = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const table = useDisposable(() => {
    const model = new TableModel(env, renderer);
    model.group.traverse((part) => part.layers.set(INNER_LAYER));
    return model;
  }, [env, renderer]);
  useLayoutEffect(() => {
    camera.layers.enable(INNER_LAYER);
    return () => camera.layers.disable(INNER_LAYER);
  }, [camera]);

  const parts = useDisposable(() => {
    const canvas = document.createElement('canvas');
    canvas.width = DISPLAY_SCREEN.width;
    canvas.height = DISPLAY_SCREEN.height;
    const reflection = canvasTexture(glassTexture());
    return {
      body: build(paintBody),
      trim: build(paintTrim),
      stand: build(paintStand),
      reflection,
      glass: glassMaterial(reflection),
      backglass: canvasTexture(novaBackglass()),
      ctx: canvas.getContext('2d')!,
      display: canvasTexture(canvas),
    };
  }, []);

  const attract = useRef<Pinball | null>(null);
  const clock = useRef({ steps: 0, display: 0, over: 0 });
  const glow = useRef(0);
  const shaken = useRef<Group>(null);
  const backglass = useRef<MeshBasicMaterial>(null);

  useFrame(({ camera }, delta) => {
    const playing = live.game instanceof Pinball ? live.game : null;
    const { highlighted, view } = useArcade.getState();
    if (view === 'play' && !playing) return;
    const elapsed = Math.min(delta, 0.1);
    const time = clock.current;

    attract.current ??= demo();
    const game = playing ?? attract.current;
    if (!playing) {
      for (time.steps += elapsed; time.steps >= STEP; time.steps -= STEP) {
        game.update(STEP, game.autopilot());
      }
      if (game.isOver && (time.over += elapsed) > 3) {
        attract.current = null;
        time.over = 0;
      }
    }

    glow.current = MathUtils.damp(glow.current, highlighted === spot.key ? 1 : 0, 9, delta);
    table.update(game, elapsed, camera.position, glow.current);
    shaken.current?.position.set(game.shove.x * 0.4, game.shove.y * 0.4, 0);
    backglass.current?.color.setScalar(0.85 + glow.current * 0.4 + game.flashers * 0.5);

    time.display += elapsed;
    if (time.display > DISPLAY_FRAME) {
      time.display = 0;
      drawDisplay(parts.ctx, game);
      parts.display.needsUpdate = true;
    }
  });

  const { highlight } = useArcade.getState();
  return (
    <group
      position={spot.position}
      onClick={(event) => {
        event.stopPropagation();
        if (event.delta <= 8) selectGame('pinball');
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        highlight(spot.key);
      }}
      onPointerOut={() => highlight(null)}
    >
      <group position={[0, TABLE_POSE.height, TABLE_POSE.depth]} rotation-x={TABLE_POSE.tilt}>
        {/* De los ejes de la mesa (z arriba, y al fondo) a los de la sala. */}
        <group
          rotation-x={-Math.PI / 2}
          scale={TABLE_POSE.scale}
          position={[(-W / 2) * TABLE_POSE.scale, 0, (L / 2) * TABLE_POSE.scale]}
        >
          <group ref={shaken}>
            <primitive object={table.group} />
            <mesh geometry={parts.body}>
              <meshStandardMaterial vertexColors roughness={0.42} metalness={0.35} />
            </mesh>
            <mesh geometry={parts.trim}>
              <meshBasicMaterial vertexColors toneMapped={false} />
            </mesh>
            <mesh position={[W / 2, L / 2, 3.4]} rotation-x={0.064} material={parts.glass} renderOrder={5}>
              <planeGeometry args={[W, L]} />
            </mesh>
          </group>
        </group>
      </group>

      <mesh geometry={parts.stand}>
        <meshStandardMaterial vertexColors roughness={0.4} metalness={0.4} />
      </mesh>
      <mesh position={[0, 1.55, -0.517]}>
        <planeGeometry args={[0.76, 0.668]} />
        <meshBasicMaterial ref={backglass} map={parts.backglass} toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.312, -0.512]}>
        <planeGeometry args={[0.66, 0.165]} />
        <meshBasicMaterial map={parts.display} toneMapped={false} />
      </mesh>
    </group>
  );
}
