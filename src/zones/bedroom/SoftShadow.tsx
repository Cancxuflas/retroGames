import type { Ref } from 'react';
import type { Mesh } from 'three';

const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FRAGMENT = `varying vec2 vUv; uniform float strength;
void main() { gl_FragColor = vec4(0.03, 0.02, 0.05, strength * smoothstep(1.0, 0.15, length(vUv * 2.0 - 1.0))); }`;

interface Props {
  ref?: Ref<Mesh>;
  uniforms: { strength: { value: number } };
  size: readonly [number, number];
  position?: [number, number, number];
}

/** Mancha de sombra para lo que se mueve: las sombras de la habitación se calculan una sola vez. */
export function SoftShadow({ ref, uniforms, size: [width, depth], position }: Props) {
  return (
    <mesh ref={ref} position={position} rotation-x={-Math.PI / 2} scale={[width, depth, 1]} raycast={() => null}>
      <planeGeometry />
      <shaderMaterial
        vertexShader={VERTEX}
        fragmentShader={FRAGMENT}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-2}
      />
    </mesh>
  );
}
