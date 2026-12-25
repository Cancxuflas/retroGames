import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { type CSSProperties, useMemo, useRef } from 'react';
import { Color, type Group, MathUtils, type MeshBasicMaterial } from 'three';
import type { Zone } from '../types';
import { highlight, selectZone, useMap } from './store';

/** Edificio de una zona con su realce: un marco de luz en el suelo y un cartel. */
export function Plot({ zone }: { zone: Zone }) {
  const { at, facing, size, color, Building } = zone.place;
  const [width, height, depth] = size;
  const on = useMap((state) => state.highlighted === zone.id && !state.target);
  const bright = useMemo(() => new Color(color).multiplyScalar(1.7), [color]);
  const frame = useRef<Group>(null);
  const materials = useRef<(MeshBasicMaterial | null)[]>([]);
  const glow = useRef(0);

  useFrame((_, delta) => {
    glow.current = MathUtils.damp(glow.current, on ? 1 : 0, 10, delta);
    frame.current!.visible = glow.current > 0.01;
    for (const material of materials.current) if (material) material.opacity = glow.current;
  });

  const sides = [
    [width + 0.5, 0.1, 0, depth / 2 + 0.2],
    [width + 0.5, 0.1, 0, -depth / 2 - 0.05],
    [0.1, depth + 0.35, -width / 2 - 0.2, 0.07],
    [0.1, depth + 0.35, width / 2 + 0.2, 0.07],
  ] as const;
  return (
    <group
      position={[at[0], 0, at[1]]}
      rotation-y={facing}
      onClick={(event) => {
        event.stopPropagation();
        // Arrastrar el dedo no cuenta como elegir la zona.
        if (event.delta <= 8) selectZone(zone.id);
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        highlight(zone.id);
      }}
      onPointerOut={() => highlight(null)}
    >
      <Building open={zone.status === 'open'} />
      <group ref={frame} position-y={0.07}>
        {sides.map(([w, d, x, z], i) => (
          <mesh key={i} position={[x, 0, z]}>
            <boxGeometry args={[w, 0.06, d]} />
            <meshBasicMaterial ref={(m) => void (materials.current[i] = m)} color={bright} transparent toneMapped={false} />
          </mesh>
        ))}
      </group>
      {on && (
        <Html position={[0, height + 1.6, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          {/* La lista de zonas ya dice lo mismo a los lectores de pantalla. */}
          <div className="map-label" style={{ '--color': color } as CSSProperties} aria-hidden="true">
            <strong>{zone.title}</strong>
            {zone.status === 'soon' ? 'Próximamente' : zone.description}
          </div>
        </Html>
      )}
    </group>
  );
}
