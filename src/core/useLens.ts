import { useThree } from '@react-three/fiber';
import { useLayoutEffect } from 'react';
import type { PerspectiveCamera } from 'three';

/** Distancias que abarca la cámara compartida mientras la zona está montada. */
export function useLens(near: number, far: number) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  useLayoutEffect(() => {
    Object.assign(camera, { near, far });
    camera.updateProjectionMatrix();
  }, [camera, near, far]);
}
