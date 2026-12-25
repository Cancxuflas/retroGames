import { type ThreeEvent, useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { type Group, MathUtils, type MeshBasicMaterial } from 'three';
import { gameById } from '../../../games/registry';
import { build } from '../../../core/Model';
import { useDisposable } from '../../../core/useDisposable';
import { selectGame } from '../route';
import { useArcade } from '../store';
import { BODY_WIDTH, HALF_WIDTH, paintCabinet, paintCabinetGlow, SCREEN, sideArt } from './cabinetGeometry';
import { CABINET_SCALE, type CabinetSpot } from './layout';
import { marqueeTexture, sideArtTexture } from './textures';
import { useAttractScreen } from './useAttractScreen';

export function Cabinet({ spot, index }: { spot: CabinetSpot; index: number }) {
  const info = gameById(spot.game);
  const { title, color, accent, screen } = info;
  const wide = screen.width > screen.height;

  const attract = useAttractScreen(info, spot.key, index * 0.012);
  const parts = useDisposable(
    () => ({
      lit: build((m) => paintCabinet(m, color)),
      glow: build((m) => paintCabinetGlow(m, color)),
      marquee: marqueeTexture(title, color, accent),
      side: sideArtTexture(color, accent),
    }),
    [title, color, accent],
  );

  const group = useRef<Group>(null);
  const trim = useRef<MeshBasicMaterial>(null);
  const marquee = useRef<MeshBasicMaterial>(null);
  const glow = useRef(0);

  useFrame((_, delta) => {
    const target = useArcade.getState().highlighted === spot.key ? 1 : 0;
    glow.current = MathUtils.damp(glow.current, target, 9, delta);
    trim.current?.color.setScalar(1.7 + glow.current * 1.5);
    marquee.current?.color.setScalar(1.05 + glow.current * 0.5);
    group.current?.scale.setScalar(CABINET_SCALE * (1 + glow.current * 0.025));
  });

  const onClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    // Arrastrar el dedo no cuenta como elegir la máquina.
    if (event.delta > 8) return;
    selectGame(spot.game);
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
      <mesh geometry={parts.lit}>
        <meshStandardMaterial vertexColors roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh geometry={parts.glow}>
        <meshBasicMaterial ref={trim} vertexColors toneMapped={false} />
      </mesh>
      <mesh geometry={sideArt}>
        <meshStandardMaterial
          map={parts.side}
          emissiveMap={parts.side}
          emissive="#ffffff"
          emissiveIntensity={0.42}
          roughness={0.4}
          side={2}
        />
      </mesh>
      <group position={SCREEN.at} rotation={[...SCREEN.turn]}>
        <mesh position-z={0.006}>
          <planeGeometry args={wide ? [0.632, 0.474] : [0.372, 0.496]} />
          <meshBasicMaterial map={attract} toneMapped={false} />
        </mesh>
      </group>

      {/* Rótulo iluminado */}
      <mesh position={[0, 1.68, 0.356]} rotation-x={0.083}>
        <planeGeometry args={[BODY_WIDTH - 0.02, 0.215]} />
        <meshBasicMaterial ref={marquee} map={parts.marquee} toneMapped={false} />
      </mesh>

      {/* Volumen invisible: hace que toda la máquina sea fácil de pulsar */}
      <mesh position={[0, 0.92, 0.02]} visible={false}>
        <boxGeometry args={[HALF_WIDTH * 2.1, 1.86, 0.95]} />
      </mesh>
    </group>
  );
}
