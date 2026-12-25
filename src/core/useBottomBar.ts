import { useEffect, useRef } from 'react';
import { useStage } from './stage';

/** Mide una barra inferior para que la cámara encuadre la escena por encima de ella. */
export function useBottomBar<T extends HTMLElement>() {
  const bar = useRef<T>(null);
  useEffect(() => {
    const observer = new ResizeObserver(() =>
      useStage.setState({ bottom: innerHeight - bar.current!.getBoundingClientRect().top }),
    );
    observer.observe(bar.current!);
    observer.observe(document.documentElement);
    return () => observer.disconnect();
  }, []);
  return bar;
}
