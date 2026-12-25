import { useDisposable } from '../../../core/useDisposable';
import { Cabinet } from './Cabinet';
import { FloorReflector } from './FloorReflector';
import { CABINETS, PINBALLS, ROOM } from './layout';
import { MuncherSign, NeonRing, NeonTube } from './Neon';
import { NovaMachine } from './pinball/NovaMachine';
import { Pinball } from './Pinball';
import { floorTexture, wallTexture } from './textures';

const DEPTH = ROOM.front - ROOM.back;
const CENTER_Z = (ROOM.front + ROOM.back) / 2;
const CYAN = '#22e6ff';
const VIOLET = '#7a3dff';
const MAGENTA = '#ff2fa8';

export function Room({ reflections }: { reflections: boolean }) {
  return (
    <>
      <color attach="background" args={['#07041a']} />
      <fog attach="fog" args={['#0a0524', 7, 17]} />
      <Lights />
      <Shell reflections={reflections} />
      <BackWall />
      {CABINETS.map((spot, i) => (
        <Cabinet key={spot.key} spot={spot} index={i} />
      ))}
      {PINBALLS.map((spot) =>
        spot.game ? (
          <NovaMachine key={spot.key} spot={spot} />
        ) : (
          <Pinball key={spot.key} id={spot.key} position={spot.position} colors={spot.colors} />
        ),
      )}
    </>
  );
}

function Lights() {
  return (
    <>
      <hemisphereLight args={['#5b48ff', '#1a0838', 0.9]} />
      <pointLight position={[0, 2.7, ROOM.back + 0.9]} color={CYAN} intensity={14} distance={8} />
      <pointLight position={[-1.4, 3, -0.8]} color={MAGENTA} intensity={13} distance={7} />
      <pointLight position={[1.4, 3, -0.8]} color="#4b5dff" intensity={18} distance={7} />
      <pointLight position={[0, 2.6, 3.4]} color="#8a5cff" intensity={26} distance={8} />
    </>
  );
}

function Shell({ reflections }: { reflections: boolean }) {
  const { side, back, floor } = useDisposable(() => {
    const wall = wallTexture();
    const backWall = wall.clone();
    wall.repeat.set(DEPTH / 2.2, ROOM.height / 2.2);
    backWall.repeat.set(ROOM.width / 2.2, ROOM.height / 2.2);
    const tiles = floorTexture();
    tiles.repeat.set(ROOM.width / 1.6, DEPTH / 1.6);
    return { side: wall, back: backWall, floor: tiles };
  }, []);

  return (
    <>
      {([-1, 1] as const).map((x) => (
        <group key={x}>
          <mesh
            position={[(x * ROOM.width) / 2, ROOM.height / 2, CENTER_Z]}
            rotation-y={(-x * Math.PI) / 2}
          >
            <planeGeometry args={[DEPTH, ROOM.height]} />
            <meshStandardMaterial map={side} bumpMap={side} bumpScale={2} roughness={0.85} />
          </mesh>
          <NeonTube
            position={[x * (ROOM.width / 2 - 0.06), ROOM.height - 0.12, CENTER_Z]}
            length={DEPTH - 0.3}
            horizontal="z"
            color={x < 0 ? MAGENTA : VIOLET}
            power={1.8}
          />
          <NeonTube
            position={[x * (ROOM.width / 2 - 0.05), 0.06, CENTER_Z]}
            length={DEPTH - 0.3}
            horizontal="z"
            color={VIOLET}
            power={1.3}
          />
        </group>
      ))}
      <mesh position={[0, ROOM.height / 2, ROOM.back]}>
        <planeGeometry args={[ROOM.width, ROOM.height]} />
        <meshStandardMaterial map={back} bumpMap={back} bumpScale={2} roughness={0.85} />
      </mesh>
      <mesh position={[0, ROOM.height, CENTER_Z]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[ROOM.width, DEPTH]} />
        <meshStandardMaterial color="#130a2c" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0, CENTER_Z]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[ROOM.width, DEPTH]} />
        {reflections ? (
          <FloorReflector
            map={floor}
            color="#8a80b8"
            resolution={768}
            mixBlur={1}
            mixStrength={32}
            blur={[180, 60]}
            mixContrast={1}
            mirror={0.7}
            depthScale={0.6}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.3}
            roughness={0.75}
            metalness={0.45}
          />
        ) : (
          <meshStandardMaterial map={floor} roughness={0.35} metalness={0.4} />
        )}
      </mesh>
    </>
  );
}

function BackWall() {
  const z = ROOM.back + 0.06;
  return (
    <>
      {[-1.36, 0, 1.36].map((x) => (
        <NeonTube key={x} position={[x, 1.15, z]} length={1.9} color={CYAN} />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <NeonRing key={i} position={[-2.5 + i * 0.42, 2.72, z]} radius={0.15} color={CYAN} />
      ))}
      <MuncherSign position={[0.55, 2.72, z]} />
    </>
  );
}
