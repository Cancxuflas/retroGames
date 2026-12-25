import { type DependencyList, useEffect, useMemo, useRef } from 'react';

const release = (item: unknown) => {
  if (typeof item === 'object' && item !== null && 'dispose' in item) (item as { dispose: () => void }).dispose();
};

/**
 * Crea geometrías, materiales o texturas y los libera al desmontar o al cambiar.
 * React Three Fiber solo libera lo declarado en JSX, no lo que se crea aparte.
 */
export function useDisposable<T extends object>(create: () => T, deps: DependencyList): T {
  const value = useMemo(create, deps);
  const current = useRef<T | null>(null);
  useEffect(() => {
    current.current = value;
    return () => {
      current.current = null;
      // En desarrollo, StrictMode desmonta y vuelve a montar: se espera por si sigue en uso.
      setTimeout(() => {
        if (current.current === value) return;
        if ('dispose' in value) release(value);
        else Object.values(value).forEach(release);
      });
    };
  }, [value]);
  return value;
}
