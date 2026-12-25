import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { BoxGeometry, MathUtils, type MeshBasicMaterial } from 'three';
import { build, type Model } from '../../../core/Model';
import { useDisposable } from '../../../core/useDisposable';
import { useArcade } from '../store';
import { backglassTexture, playfieldTexture } from './textures';

interface Props {
  id: string;
  position: readonly [number, number, number];
  colors: readonly [string, string];
}

const TABLE = { at: [0, 0.88, 0.12], turn: [0.11, 0, 0] } as const;
const BLACK = '#160e2c';
const STEEL = '#c9c4e0';

/** Patas de acero, iguales en los dos pinballs. */
export function paintLegs(m: Model, x: number) {
  for (const side of [-x, x]) for (const z of [-0.5, 0.74]) m.add(new BoxGeometry(0.05, 0.74, 0.05), STEEL, [side, 0.36, z]);
}

function paintBody(m: Model) {
  m.group(TABLE.at, TABLE.turn, (table) => {
    table.add(new BoxGeometry(0.74, 0.3, 1.4), BLACK);
    for (const x of [-0.372, 0.372]) table.add(new BoxGeometry(0.03, 0.03, 1.42), STEEL, [x, 0.15, 0]);
  });
  m.add(new BoxGeometry(0.8, 0.74, 0.2), BLACK, [0, 1.5, -0.55]);
  paintLegs(m, 0.32);
}

/** Mueble sin juego, a la espera de su propia mesa. */
export function Pinball({ id, position, colors: [color, accent] }: Props) {
  const parts = useDisposable(
    () => ({ lit: build(paintBody), field: playfieldTexture(color, accent), glass: backglassTexture(color, accent) }),
    [color, accent],
  );
  const field = useRef<MeshBasicMaterial>(null);
  const glass = useRef<MeshBasicMaterial>(null);
  const glow = useRef(0);

  useFrame((_, delta) => {
    const target = useArcade.getState().highlighted === id ? 1 : 0;
    glow.current = MathUtils.damp(glow.current, target, 9, delta);
    field.current?.color.setScalar(0.8 + glow.current * 0.5);
    glass.current?.color.setScalar(0.85 + glow.current * 0.5);
  });

  return (
    <group
      position={[...position]}
      onClick={(event) => {
        event.stopPropagation();
        if (event.delta <= 8) {
          useArcade.getState().notify('Este pinball todavía no funciona. Prueba el de al lado.');
        }
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        useArcade.getState().highlight(id);
      }}
      onPointerOut={() => useArcade.getState().highlight(null)}
    >
      <mesh geometry={parts.lit}>
        <meshStandardMaterial vertexColors roughness={0.4} metalness={0.4} />
      </mesh>
      <group position={TABLE.at} rotation={[...TABLE.turn]}>
        <mesh position-y={0.153} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[0.66, 1.3]} />
          <meshBasicMaterial ref={field} map={parts.field} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0.703]}>
          <planeGeometry args={[0.72, 0.045]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[0, 1.5, -0.447]}>
        <planeGeometry args={[0.72, 0.64]} />
        <meshBasicMaterial ref={glass} map={parts.glass} toneMapped={false} />
      </mesh>
    </group>
  );
}
