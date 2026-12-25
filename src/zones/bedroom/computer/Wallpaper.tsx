import { useEffect, useRef } from 'react';
import { paintWallpaper } from './wallpapers';

/** Fondo de escritorio a la resolución de su hueco. */
export function Wallpaper({ id }: { id: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current!;
    const observer = new ResizeObserver(() => {
      const scale = Math.min(devicePixelRatio, 2);
      element.width = Math.max(1, element.clientWidth * scale);
      element.height = Math.max(1, element.clientHeight * scale);
      paintWallpaper(element.getContext('2d')!, element.width, element.height, id);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [id]);
  return <canvas ref={canvas} className="wallpaper" aria-hidden="true" />;
}
