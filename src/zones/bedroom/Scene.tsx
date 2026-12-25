import { useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { useEffect, useMemo } from 'react';
import { type PerspectiveCamera, Vector3 } from 'three';
import { Hotspot } from '../../core/Hotspot';
import { frameShot, placeCamera } from '../../core/shot';
import { useStage } from '../../core/stage';
import { useLens } from '../../core/useLens';
import { useStaticShadows } from '../../core/useStaticShadows';
import { useSway } from '../../core/useSway';
import { Derek } from './derek/Derek';
import { Furniture } from './Furniture';
import { ROOM } from './layout';
import { Lighting } from './Lighting';
import { MODELS } from './models';
import { OBJECTS } from './objects';
import { useBedroom } from './store';

export default function BedroomScene() {
  const quality = useStage((state) => state.quality);
  const { highlighted, ceiling, lamp } = useBedroom();
  useEffect(() => useStage.setState({ pointing: highlighted !== null }), [highlighted]);
  useStaticShadows();

  return (
    <>
      <color attach="background" args={['#1a1524']} />
      <Lighting />
      <Furniture />
      {OBJECTS.map(({ id, title, hint, marker, use }) => {
        const Object = MODELS[id]!;
        return (
          <Hotspot
            key={id}
            title={title}
            hint={hint({ ceiling, lamp })}
            marker={marker}
            highlighted={highlighted === id}
            onHighlight={(on) => useBedroom.setState({ highlighted: on ? id : null })}
            onUse={use}
          >
            <Object />
          </Hotspot>
        );
      })}
      <Derek />
      <RoomCamera />
      <EffectComposer multisampling={quality === 0 ? 0 : 4}>
        <Bloom mipmapBlur intensity={0.6} luminanceThreshold={0.92} luminanceSmoothing={0.2} />
        <Vignette offset={0.28} darkness={0.55} />
      </EffectComposer>
    </>
  );
}

/** Vista de casa de muñecas: se ven el fondo y la pared izquierda. */
function RoomCamera() {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const bottom = useStage((state) => state.bottom);
  const sway = useSway();
  useLens(0.5, 80);
  const shot = useMemo(() => {
    const x = ROOM.width / 2;
    const z = ROOM.depth / 2;
    const points = [
      [-x, 0, z], [x, 0, -z], [-x, ROOM.height, -z], [-x, ROOM.height, z], [x, ROOM.height, -z],
      // El suelo de delante está libre: puede quedar tras la barra.
      [x * 0.75, 0, z * 0.75],
    ].map(([a, b, c]) => new Vector3(a, b, c));
    const tall = size.width < size.height;
    const view = { yaw: 0.5, pitch: tall ? 0.6 : 0.42, fov: 30 };
    return frameShot(points, view, size, { top: Math.min(48, size.height * 0.07), bottom, left: 12, right: 12 });
  }, [size, bottom]);
  useFrame(() => {
    const { x, y } = sway.current;
    placeCamera(camera, shot, shot, 0, { yaw: x * 0.07, pitch: -y * 0.04 });
  });
  return null;
}
