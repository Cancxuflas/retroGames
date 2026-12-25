import { MeshReflectorMaterial } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import type { ComponentProps } from 'react';
import type { Mesh, Object3D, WebGLRenderer } from 'three';
import { useDisposable } from '../../../core/useDisposable';

type Disposable = { dispose: () => void };

/**
 * Anota lo que el reflector de drei usa por dentro (destinos de dibujo y pase de
 * desenfoque). La librería no lo libera ni da acceso a ello, y sin esto cada visita
 * a la sala dejaría ocupados varios megas de memoria gráfica.
 */
class ReflectorResources {
  private readonly items = new Set<Disposable>();
  private restore: (() => void) | null = null;

  /** Solo hace falta observar un fotograma: después usa siempre los mismos recursos. */
  start(gl: WebGLRenderer, room: Object3D) {
    if (this.items.size > 0) return;
    const { setRenderTarget, render } = gl;
    gl.setRenderTarget = (target, ...rest) => {
      if (target) {
        this.items.add(target);
        if (target.depthTexture) this.items.add(target.depthTexture);
      }
      setRenderTarget.call(gl, target, ...rest);
    };
    gl.render = (scene, camera) => {
      if (scene !== room) scene.traverse((part) => this.addMesh(part as Mesh));
      render.call(gl, scene, camera);
    };
    this.restore = () => Object.assign(gl, { setRenderTarget, render });
  }

  stop() {
    this.restore?.();
    this.restore = null;
  }

  private addMesh({ geometry, material }: Partial<Mesh>) {
    if (geometry) this.items.add(geometry);
    for (const item of [material ?? []].flat()) this.items.add(item);
  }

  dispose() {
    this.stop();
    for (const item of this.items) item.dispose();
    this.items.clear();
  }
}

export function FloorReflector(props: ComponentProps<typeof MeshReflectorMaterial>) {
  const resources = useDisposable(() => new ReflectorResources(), []);
  return (
    <>
      {/* El orden importa: se observa justo lo que dibuja el reflector. */}
      <EachFrame run={(gl, scene) => resources.start(gl, scene)} />
      <MeshReflectorMaterial {...props} />
      <EachFrame run={() => resources.stop()} />
    </>
  );
}

function EachFrame({ run }: { run: (gl: WebGLRenderer, scene: Object3D) => void }) {
  useFrame(({ gl, scene }) => run(gl, scene));
  return null;
}
