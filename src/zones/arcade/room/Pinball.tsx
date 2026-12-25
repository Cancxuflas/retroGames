import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { MathUtils, type MeshBasicMaterial } from 'three';
import { useDisposable } from '../../../core/useDisposable';
import { useArcade } from '../store';
import { backglassTexture, playfieldTexture } from './textures';

interface Props {
  id: string;
  position: readonly [number, number, number];
  colors: readonly [string, string];
}

/** Mueble sin juego, a la espera de su propia mesa. */
export function Pinball({ id, position, colors: [color, accent] }: Props) {
  const textures = useDisposable(
    () => ({ field: playfieldTexture(color, accent), glass: backglassTexture(color, accent) }),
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
      <group position={[0, 0.88, 0.12]} rotation-x={0.11}>
        <mesh>
          <boxGeometry args={[0.74, 0.3, 1.4]} />
          <meshStandardMaterial color="#160e2c" roughness={0.45} metalness={0.3} />
        </mesh>
        <mesh position-y={0.153} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[0.66, 1.3]} />
          <meshBasicMaterial ref={field} map={textures.field} toneMapped={false} />
        </mesh>
        {[-0.372, 0.372].map((x) => (
          <mesh key={x} position={[x, 0.15, 0]}>
            <boxGeometry args={[0.03, 0.03, 1.42]} />
            <meshStandardMaterial color="#c9c4e0" metalness={0.95} roughness={0.2} />
          </mesh>
        ))}
        <mesh position={[0, 0, 0.703]}>
          <planeGeometry args={[0.72, 0.045]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[0, 1.5, -0.55]}>
        <boxGeometry args={[0.8, 0.74, 0.2]} />
        <meshStandardMaterial color="#160e2c" roughness={0.45} metalness={0.3} />
      </mesh>
      <mesh position={[0, 1.5, -0.447]}>
        <planeGeometry args={[0.72, 0.64]} />
        <meshBasicMaterial ref={glass} map={textures.glass} toneMapped={false} />
      </mesh>
      {[-0.32, 0.32].flatMap((x) =>
        [-0.5, 0.74].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.36, z]}>
            <boxGeometry args={[0.05, 0.74, 0.05]} />
            <meshStandardMaterial color="#c9c4e0" metalness={0.9} roughness={0.3} />
          </mesh>
        )),
      )}
    </group>
  );
}
