import { useMemo } from 'react';
import { useDisposable } from '../../../core/useDisposable';
import { CatmullRomCurve3, Color, CurvePath, LineCurve3, TubeGeometry, Vector3 } from 'three';

type Point = readonly [number, number];

/** Color por encima de 1 para que el efecto de resplandor lo recoja. */
const useNeonColor = (color: string, power: number) =>
  useMemo(() => new Color(color).multiplyScalar(power), [color, power]);

interface TubeProps {
  position: [number, number, number];
  length: number;
  color: string;
  horizontal?: 'x' | 'z';
  power?: number;
}

export function NeonTube({ position, length, color, horizontal, power = 2.2 }: TubeProps) {
  const value = useNeonColor(color, power);
  const rotation: [number, number, number] =
    horizontal === 'x' ? [0, 0, Math.PI / 2] : horizontal === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0];
  return (
    <mesh position={position} rotation={rotation}>
      <capsuleGeometry args={[0.022, length, 4, 10]} />
      <meshBasicMaterial color={value} toneMapped={false} />
    </mesh>
  );
}

export function NeonRing({
  position,
  radius,
  color,
}: {
  position: [number, number, number];
  radius: number;
  color: string;
}) {
  const value = useNeonColor(color, 2.2);
  return (
    <mesh position={position}>
      <torusGeometry args={[radius, 0.02, 8, 48]} />
      <meshBasicMaterial color={value} toneMapped={false} />
    </mesh>
  );
}

export function NeonLine({
  points,
  color,
  closed = false,
  smooth = false,
}: {
  points: readonly Point[];
  color: string;
  closed?: boolean;
  smooth?: boolean;
}) {
  const geometry = useDisposable(() => {
    const vectors = points.map(([x, y]) => new Vector3(x, y, 0));
    if (smooth) return new TubeGeometry(new CatmullRomCurve3(vectors, closed), 90, 0.021, 8, closed);
    const path = new CurvePath<Vector3>();
    const last = closed ? vectors.length : vectors.length - 1;
    for (let i = 0; i < last; i++) {
      path.add(new LineCurve3(vectors[i]!, vectors[(i + 1) % vectors.length]!));
    }
    return new TubeGeometry(path as never, 120, 0.021, 8, false);
  }, [points, closed, smooth]);
  const value = useNeonColor(color, 2.2);
  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial color={value} toneMapped={false} />
    </mesh>
  );
}

const MUNCHER: Point[] = [
  [0.3, 0.27],
  [0.2, 0.34],
  [-0.2, 0.34],
  [-0.32, 0.22],
  [-0.32, -0.22],
  [-0.2, -0.34],
  [0.2, -0.34],
  [0.3, -0.27],
  [-0.04, 0],
];
const ANTENNA: Point[] = [
  [-0.14, 0.34],
  [-0.24, 0.52],
];

/** El protagonista de Tragapilas, en neón, comiéndose una fila de puntos. */
export function MuncherSign({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <NeonLine points={MUNCHER} color="#ff7a14" closed />
      <NeonLine points={ANTENNA} color="#ff7a14" />
      <NeonRing position={[-0.25, 0.55, 0]} radius={0.03} color="#ff7a14" />
      <NeonRing position={[-0.03, 0.2, 0]} radius={0.03} color="#22e6ff" />
      {[0.5, 0.78, 1.06, 1.34].map((x) => (
        <NeonRing key={x} position={[x, 0, 0]} radius={0.055} color="#22e6ff" />
      ))}
    </group>
  );
}
