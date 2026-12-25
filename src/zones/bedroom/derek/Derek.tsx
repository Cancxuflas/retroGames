import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { type Group, MathUtils, Vector3 } from 'three';
import { Hotspot } from '../../../core/Hotspot';
import { reducedMotion } from '../../../core/motion';
import { useDisposable } from '../../../core/useDisposable';
import { STEP } from '../../../engine/types';
import { useBedroom } from '../store';
import { Brain, turnTo } from './brain';
import { CatModel } from './CatModel';
import { type Activity, approach, poseAt } from './pose';
import { speak } from './voice';

const SIZE = 1.45;
/** Cuánto atiende al cursor según lo que hace. */
const CURIOSITY: Partial<Record<Activity, number>> = { sit: 1, stand: 1, loaf: 0.9, walk: 0.35 };
const MEOW_SECONDS = 0.85;
const NOTICES = {
  purrs: 'Derek ronronea.',
  tires: 'Derek maúlla: ya ha tenido bastante.',
  leaves: 'Derek maúlla y se marcha.',
  busy: null,
};

const target = new Vector3();
const { clamp, damp } = MathUtils;

const SHADOW_VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SHADOW_FRAGMENT = `varying vec2 vUv; uniform float strength;
void main() { gl_FragColor = vec4(0.03, 0.02, 0.05, strength * smoothstep(1.0, 0.15, length(vUv * 2.0 - 1.0))); }`;

export function Derek({ quiet }: { quiet: boolean }) {
  const model = useDisposable(() => new CatModel(), []);
  const place = useRef<Group>(null);
  const body = useRef<Group>(null);
  const highlighted = useBedroom((state) => state.highlighted === 'derek');
  const mouth = useRef(0);
  const brain = useMemo(
    () =>
      new Brain(
        {
          random: Math.random,
          play: (sound) => {
            if (sound === 'meow') mouth.current = MEOW_SECONDS;
            speak(sound);
          },
        },
        reducedMotion(),
      ),
    [],
  );
  const now = useRef({
    pose: poseAt(brain.motion),
    time: 0,
    eyes: 1,
    light: 0.5,
    look: { yaw: 0, pitch: 0, weight: 0 },
    pointer: { x: 0, y: 0, moved: 100 },
    blink: 3,
  });
  const strength = useMemo(() => ({ strength: { value: 0.6 } }), []);

  useEffect(() => {
    const petDerek = () => {
      const notice = NOTICES[brain.pet()];
      if (notice) useBedroom.setState({ notice });
    };
    useBedroom.setState({ petDerek });
    const stop = useBedroom.subscribe((lights, before) => {
      if ((lights.ceiling && !before.ceiling) || (lights.lamp && !before.lamp)) brain.dazzle();
    });
    return () => {
      stop();
      useBedroom.setState({ petDerek: null });
    };
  }, [brain]);

  useFrame(({ camera, pointer }, delta) => {
    const s = now.current;
    const dt = Math.min(delta, 0.1);
    // El comportamiento va a paso fijo: no depende de los fotogramas del equipo.
    for (s.time += dt; s.time >= STEP; s.time -= STEP) brain.update(STEP);

    const { activity, position } = brain;
    const isPetted = brain.petted > 0;
    place.current!.position.set(...position);
    body.current!.rotation.y = brain.yaw;
    const pace = activity === 'walk' || activity === 'jump' ? 16 : 5;
    approach(s.pose, poseAt(brain.motion), 1 - Math.exp(-pace * dt));

    // Sigue el cursor con la cabeza, hasta donde le da el cuello y mientras se mueva.
    if (Math.hypot(pointer.x - s.pointer.x, pointer.y - s.pointer.y) > 0.004) {
      s.pointer = { x: pointer.x, y: pointer.y, moved: 0 };
    } else s.pointer.moved += dt;
    const head = s.pose.head;
    target.set(pointer.x, pointer.y, 0.5).unproject(camera).sub(camera.position).normalize();
    const reach = camera.position.distanceTo(place.current!.position) * 0.86;
    target.multiplyScalar(reach).add(camera.position).sub(place.current!.position);
    target.y -= head[1] * SIZE;
    const yaw = turnTo(brain.yaw, Math.atan2(target.x, target.z));
    const pitch = -Math.atan2(target.y, Math.hypot(target.x, target.z));
    const isWatching = !isPetted && s.pointer.moved < 6 && Math.abs(yaw) < 1.9;
    s.look.weight = damp(s.look.weight, isWatching ? (CURIOSITY[activity] ?? 0) : 0, 4, dt);
    s.look.yaw = damp(s.look.yaw, clamp(yaw, -1.15, 1.15), 7, dt);
    s.look.pitch = damp(s.look.pitch, clamp(pitch, -0.55, 0.5), 7, dt);
    const shown = {
      ...s.pose,
      face: [
        MathUtils.lerp(s.pose.face[0], s.look.yaw, s.look.weight),
        MathUtils.lerp(s.pose.face[1], s.look.pitch, s.look.weight),
        s.pose.face[2],
      ] as typeof s.pose.face,
    };

    const { ceiling, lamp } = useBedroom.getState();
    s.light = damp(s.light, ceiling ? 1 : lamp ? 0.5 : 0, 5, dt);
    s.eyes = damp(s.eyes, brain.eyes, brain.alert > 0 ? 14 : 5, dt);
    s.blink -= dt;
    if (s.blink < -0.16) s.blink = 2.5 + Math.random() * 5;
    const lids = s.blink < 0 ? Math.abs(s.blink + 0.08) / 0.08 : 1;
    mouth.current = Math.max(0, mouth.current - dt);
    model.update(shown, {
      eyes: s.eyes * lids,
      pupils: 0.95 - s.light * 0.8,
      light: s.light,
      mouth: Math.sin((mouth.current / MEOW_SECONDS) * Math.PI),
      ears: activity === 'jump' || activity === 'crouch' ? 0.6 : isPetted ? 0.35 : 0,
    });

    strength.strength.value = damp(strength.strength.value, brain.isLeaping ? 0 : 0.62, 14, dt);
  });

  return (
    <group ref={place}>
      <Hotspot
        title="Derek"
        hint="Acariciar"
        marker={[0, 0.72, 0]}
        highlighted={highlighted}
        quiet={quiet}
        onHighlight={(on) => useBedroom.setState({ highlighted: on ? 'derek' : null })}
        onUse={() => useBedroom.getState().petDerek?.()}
      >
        <group ref={body}>
          <primitive object={model.group} scale={SIZE} />
          {/* Volumen que recibe el puntero, más fácil de acertar que la silueta. */}
          <mesh visible={false} position={[0, 0.24, 0.02]} scale={[0.2, 0.29, 0.33]}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
          <mesh position={[0, 0.006, -0.02]} rotation-x={-Math.PI / 2} scale={[0.5, 0.78, 1]}>
            <planeGeometry />
            <shaderMaterial
              vertexShader={SHADOW_VERTEX}
              fragmentShader={SHADOW_FRAGMENT}
              uniforms={strength}
              transparent
              depthWrite={false}
              polygonOffset
              polygonOffsetFactor={-2}
            />
          </mesh>
        </group>
      </Hotspot>
    </group>
  );
}
