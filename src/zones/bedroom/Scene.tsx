import { useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { useEffect, useMemo, useRef } from 'react';
import { MathUtils, type PerspectiveCamera, Vector3 } from 'three';
import { Hotspot } from '../../core/Hotspot';
import { ease, reducedMotion } from '../../core/motion';
import { frameShot, placeCamera } from '../../core/shot';
import { useStage } from '../../core/stage';
import { useLens } from '../../core/useLens';
import { useStaticShadows } from '../../core/useStaticShadows';
import { useSway } from '../../core/useSway';
import { screenShot } from './computer/screen';
import { Derek } from './derek/Derek';
import { Furniture } from './Furniture';
import { ROOM } from './layout';
import { Lighting } from './Lighting';
import { MODELS } from './models';
import { OBJECTS } from './objects';
import { useComputerPath } from './route';
import { useBedroom } from './store';
import { Toys } from './toys/Toys';

export default function BedroomScene() {
  const quality = useStage((state) => state.quality);
  const { highlighted, ceiling, lamp } = useBedroom();
  const atComputer = useComputerPath() !== null;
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
            quiet={atComputer}
            onHighlight={(on) => useBedroom.setState({ highlighted: on ? id : null })}
            onUse={use}
          >
            <Object />
          </Hotspot>
        );
      })}
      <Derek quiet={atComputer} />
      <Toys quiet={atComputer} />
      <RoomCamera atComputer={atComputer} />
      <EffectComposer multisampling={quality === 0 ? 0 : 4}>
        <Bloom mipmapBlur intensity={0.6} luminanceThreshold={0.92} luminanceSmoothing={0.2} />
        <Vignette offset={0.28} darkness={0.55} />
      </EffectComposer>
    </>
  );
}

const FOV = 30;
/** Lo que tarda la cámara en ir hasta el ordenador, en segundos. */
const SIT_SECONDS = 1.3;

/** Vista de casa de muñecas: se ven el fondo y la pared izquierda. Desde ella se acerca al ordenador. */
function RoomCamera({ atComputer }: { atComputer: boolean }) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const bottom = useStage((state) => state.bottom);
  const sway = useSway();
  // Si se llega con la dirección del ordenador, no hay viaje.
  const progress = useRef(atComputer ? 1 : 0);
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
    const view = { yaw: 0.5, pitch: tall ? 0.6 : 0.42, fov: FOV };
    return frameShot(points, view, size, { top: Math.min(48, size.height * 0.07), bottom, left: 12, right: 12 });
  }, [size, bottom]);
  const seat = useMemo(() => screenShot(size, FOV), [size]);
  useFrame((_, delta) => {
    const step = reducedMotion() ? 1 : Math.min(delta, 0.05) / SIT_SECONDS;
    progress.current = MathUtils.clamp(progress.current + (atComputer ? step : -step), 0, 1);
    const seated = atComputer && progress.current === 1;
    if (useBedroom.getState().seated !== seated) useBedroom.setState({ seated });
    const { x, y } = sway.current;
    const t = ease(progress.current);
    placeCamera(camera, shot, seat, t, { yaw: x * 0.07 * (1 - t), pitch: -y * 0.04 * (1 - t) });
  });
  return null;
}
