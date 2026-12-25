import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { type ReactNode, useRef } from 'react';
import { type Group, MathUtils, type Mesh, type MeshBasicMaterial, type PerspectiveCamera, Vector3 } from 'three';
import { reducedMotion } from './motion';

const RADIUS = 0.032;
const MIN_PIXELS = 4;
const place = new Vector3();

interface Props {
  title: string;
  hint: string;
  /** Dónde va la señal, respecto al origen de la escena. */
  marker: readonly [number, number, number];
  highlighted: boolean;
  onHighlight: (on: boolean) => void;
  onUse: () => void;
  /** Sin señal: el objeto sigue ahí, pero no es momento de usarlo. */
  quiet?: boolean;
  children: ReactNode;
}

/** Objeto con el que se puede interactuar: un punto discreto lo señala y crece al apuntarlo. */
export function Hotspot({ title, hint, marker, highlighted, onHighlight, onUse, quiet = false, children }: Props) {
  const signal = useRef<Group>(null);
  const ring = useRef<Mesh>(null);
  const size = useRef(1);
  useFrame(({ camera, clock, size: view }, delta) => {
    size.current = MathUtils.damp(size.current, highlighted ? 1.7 : 1, 10, delta);
    signal.current!.quaternion.copy(camera.quaternion);
    // En pantallas pequeñas la señal no baja de unos píxeles: tiene que poder verse.
    const { fov } = camera as PerspectiveCamera;
    signal.current!.getWorldPosition(place);
    const pixel = (2 * camera.position.distanceTo(place) * Math.tan(MathUtils.degToRad(fov) / 2)) / view.height;
    signal.current!.scale.setScalar(size.current * Math.max(1, (MIN_PIXELS * pixel) / RADIUS));
    const beat = reducedMotion() ? 0.35 : (clock.elapsedTime * 0.45 + marker[0]) % 1;
    ring.current!.scale.setScalar(1 + beat * 1.3);
    (ring.current!.material as MeshBasicMaterial).opacity = (1 - beat) * 0.8;
  });
  return (
    <group
      onClick={(event) => {
        event.stopPropagation();
        // Arrastrar el dedo no cuenta como pulsar.
        if (event.delta <= 8) onUse();
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        onHighlight(true);
      }}
      onPointerOut={() => onHighlight(false)}
    >
      {children}
      <group ref={signal} position={[...marker]} visible={!quiet}>
        <mesh renderOrder={10}>
          <circleGeometry args={[RADIUS, 20]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.95} depthTest={false} toneMapped={false} />
        </mesh>
        <mesh ref={ring} renderOrder={10}>
          <ringGeometry args={[0.044, 0.054, 28]} />
          <meshBasicMaterial color="#ffffff" transparent depthTest={false} toneMapped={false} />
        </mesh>
        {/* Zona de pulsación cómoda para el dedo. */}
        <mesh visible={false}>
          <circleGeometry args={[0.2, 12]} />
        </mesh>
        {highlighted && !quiet && (
          <Html position={[0, 0.22, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
            {/* Los botones de la interfaz ya dicen lo mismo a los lectores de pantalla. */}
            <div className="tag" aria-hidden="true">
              <strong>{title}</strong>
              {hint}
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}
