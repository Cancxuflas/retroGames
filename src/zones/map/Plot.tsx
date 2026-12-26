import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { type CSSProperties, useMemo, useRef } from 'react';
import { Color, MathUtils, type Mesh, type MeshBasicMaterial } from 'three';
import { build } from '../../core/Model';
import { grow } from '../../core/outline';
import { useDisposable } from '../../core/useDisposable';
import type { Zone } from '../types';
import { footprint } from './layout';
import { highlight, selectZone, useMap } from './store';

/** Edificio de una zona con su realce: un marco de luz en el suelo y un cartel. */
export function Plot({ zone }: { zone: Zone }) {
  const { at, level, facing, size, color, Building } = zone.place;
  const [width, height, depth] = size;
  const on = useMap((state) => state.highlighted === zone.id && !state.target);
  const bright = useMemo(() => new Color(color).multiplyScalar(1.7), [color]);
  const frame = useRef<Mesh>(null);
  const glow = useRef(0);

  useFrame((_, delta) => {
    glow.current = MathUtils.damp(glow.current, on ? 1 : 0, 10, delta);
    frame.current!.visible = glow.current > 0.01;
    (frame.current!.material as MeshBasicMaterial).opacity = glow.current;
  });

  // El edificio tapa el centro de la losa: solo asoma el borde.
  const halo = useDisposable(
    () => build((m) => m.slab(grow(footprint(width, depth), 0.42), 0.03, [0, 0, 0], '#ffffff', undefined, 0)),
    [width, depth],
  );
  return (
    <group
      position={[at[0], level, at[1]]}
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
      <mesh ref={frame} geometry={halo} position-y={0.09}>
        <meshBasicMaterial color={bright} transparent toneMapped={false} />
      </mesh>
      {on && (
        <Html position={[0, height + 1.6, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          {/* La lista de zonas ya dice lo mismo a los lectores de pantalla. */}
          <div className="tag" style={{ '--color': color } as CSSProperties} aria-hidden="true">
            <strong>{zone.title}</strong>
            {zone.status === 'soon' ? 'Próximamente' : zone.description}
          </div>
        </Html>
      )}
    </group>
  );
}
