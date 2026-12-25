import { useThree } from '@react-three/fiber';
import { useLayoutEffect } from 'react';
import { PCFShadowMap } from 'three';

/** Sombras de lo que no se mueve: se calculan al montar y no en cada fotograma. */
export function useStaticShadows() {
  const gl = useThree((state) => state.gl);
  useLayoutEffect(() => {
    Object.assign(gl.shadowMap, { enabled: true, type: PCFShadowMap, autoUpdate: false, needsUpdate: true });
    return () => void Object.assign(gl.shadowMap, { enabled: false, autoUpdate: true });
  }, [gl]);
}
