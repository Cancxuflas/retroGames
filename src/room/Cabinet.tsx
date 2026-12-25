import { type ThreeEvent, useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { type Group, MathUtils, type MeshBasicMaterial } from 'three';
import { gameById } from '../games/registry';
import { useArcade } from '../store';
import { BODY_WIDTH, cabinetGeometry, HALF_WIDTH, PANEL } from './cabinetGeometry';
import { CABINET_SCALE, type CabinetSpot } from './layout';
import { comingSoonTexture, marqueeTexture, sideArtTexture } from './textures';
import { useAttractScreen } from './useAttractScreen';

const OFF = { title: 'Pronto', color: '#5a4bd6', accent: '#8f7bff' };
const BUTTON_COLORS = ['#ff3d5a', '#ffd23f', '#22e6ff', '#4dff9d'];

export function Cabinet({ spot, index }: { spot: CabinetSpot; index: number }) {
  const info = spot.game ? gameById(spot.game) : null;
  const { title, color, accent } = info ?? OFF;
  const lit = info !== null;
  const wide = info !== null && info.screen.width > info.screen.height;

  const attract = useAttractScreen(info, index * 0.012);
  const textures = useMemo(
    () => ({
      marquee: marqueeTexture(title, color, accent),
      side: sideArtTexture(color, accent),
      soon: info ? null : comingSoonTexture(),
    }),
    [info, title, color, accent],
  );

  const group = useRef<Group>(null);
  const trims = useRef<(MeshBasicMaterial | null)[]>([]);
  const marquee = useRef<MeshBasicMaterial>(null);
  const glow = useRef(0);

  useFrame((_, delta) => {
    const target = useArcade.getState().highlighted === spot.key ? 1 : 0;
    glow.current = MathUtils.damp(glow.current, target, 9, delta);
    const level = (lit ? 1.7 : 0.45) + glow.current * 1.5;
    for (const trim of trims.current) trim?.color.set(color).multiplyScalar(level);
    marquee.current?.color.setScalar((lit ? 1.05 : 0.3) + glow.current * 0.5);
    group.current?.scale.setScalar(CABINET_SCALE * (1 + glow.current * 0.025));
  });

  const onClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    // Arrastrar el dedo no cuenta como elegir la máquina.
    if (event.delta > 8) return;
    const { select, notify } = useArcade.getState();
    if (spot.game) select(spot.game);
    else notify('Esta máquina todavía no tiene juego. Prueba una de las encendidas.');
  };

  return (
    <group
      ref={group}
      position={spot.position}
      rotation-y={spot.rotation}
      scale={CABINET_SCALE}
      onClick={onClick}
      onPointerOver={(event) => {
        event.stopPropagation();
        useArcade.getState().highlight(spot.key);
      }}
      onPointerOut={() => useArcade.getState().highlight(null)}
    >
      <mesh geometry={cabinetGeometry.body}>
        <meshStandardMaterial color="#221a40" roughness={0.55} metalness={0.2} />
      </mesh>

      {([-1, 1] as const).map((side, i) => (
        <group key={side}>
          <mesh
            geometry={cabinetGeometry.side}
            position-x={side * (BODY_WIDTH / 2 + PANEL / 2)}
          >
            <meshStandardMaterial color="#1a1232" roughness={0.45} metalness={0.25} />
          </mesh>
          <mesh geometry={side < 0 ? cabinetGeometry.artLeft : cabinetGeometry.artRight}>
            <meshStandardMaterial
              map={textures.side}
              emissiveMap={textures.side}
              emissive="#ffffff"
              emissiveIntensity={lit ? 0.42 : 0.1}
              roughness={0.4}
              side={2}
            />
          </mesh>
          <mesh geometry={side < 0 ? cabinetGeometry.trimLeft : cabinetGeometry.trimRight}>
            <meshBasicMaterial ref={(m) => void (trims.current[i] = m)} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Pantalla con su marco, inclinada como el perfil */}
      <group position={[0, 1.25, 0.136]} rotation-x={-0.273}>
        <mesh>
          <planeGeometry args={[BODY_WIDTH, 0.51]} />
          <meshStandardMaterial color="#05030c" roughness={0.25} metalness={0.4} />
        </mesh>
        <mesh position-z={0.006}>
          <planeGeometry args={wide ? [0.632, 0.474] : [0.372, 0.496]} />
          <meshBasicMaterial map={attract ?? textures.soon} toneMapped={false} />
        </mesh>
      </group>

      {/* Rótulo iluminado */}
      <mesh position={[0, 1.68, 0.356]} rotation-x={0.083}>
        <planeGeometry args={[BODY_WIDTH - 0.02, 0.215]} />
        <meshBasicMaterial ref={marquee} map={textures.marquee} toneMapped={false} />
      </mesh>

      <ControlPanel color={color} lit={lit} />
      <CoinDoor color={color} />

      {/* Volumen invisible: hace que toda la máquina sea fácil de pulsar */}
      <mesh position={[0, 0.92, 0.02]} visible={false}>
        <boxGeometry args={[HALF_WIDTH * 2.1, 1.86, 0.95]} />
      </mesh>
    </group>
  );
}

function ControlPanel({ color, lit }: { color: string; lit: boolean }) {
  return (
    <group position={[0, 0.952, 0.332]} rotation-x={0.367}>
      <mesh position-y={0.002} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[BODY_WIDTH - 0.02, 0.27]} />
        <meshStandardMaterial color="#1d1438" roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position={[-0.17, 0.04, 0]}>
        <cylinderGeometry args={[0.009, 0.009, 0.08, 8]} />
        <meshStandardMaterial color="#c8c8d8" metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh position={[-0.17, 0.092, 0]}>
        <sphereGeometry args={[0.026, 18, 14]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} roughness={0.2} />
      </mesh>
      {BUTTON_COLORS.map((button, i) => (
        <mesh key={button} position={[0.06 + (i % 2) * 0.09 + i * 0.012, 0.012, i < 2 ? -0.045 : 0.045]}>
          <cylinderGeometry args={[0.024, 0.027, 0.022, 18]} />
          <meshStandardMaterial
            color={button}
            emissive={button}
            emissiveIntensity={lit ? 0.9 : 0.12}
            roughness={0.3}
          />
        </mesh>
      ))}
    </group>
  );
}

function CoinDoor({ color }: { color: string }) {
  return (
    <group position={[0, 0.4, 0.322]}>
      <mesh position-z={0.006}>
        <boxGeometry args={[0.3, 0.36, 0.014]} />
        <meshStandardMaterial color="#2a2440" metalness={0.75} roughness={0.35} />
      </mesh>
      {[-0.06, 0.06].map((x) => (
        <mesh key={x} position={[x, 0.07, 0.016]}>
          <boxGeometry args={[0.05, 0.07, 0.008]} />
          <meshStandardMaterial color="#000000" emissive={color} emissiveIntensity={1.2} />
        </mesh>
      ))}
    </group>
  );
}
