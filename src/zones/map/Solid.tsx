import { useMemo } from 'react';
import { CanvasTexture, Color, SRGBColorSpace } from 'three';
import { Model } from '../../core/Model';
import { useDisposable } from '../../core/useDisposable';

interface Props {
  /** Piezas que reciben luz. Debe ser una función estable, definida fuera del componente. */
  paint: (model: Model) => void;
  /** Piezas que brillan: ventanas, rótulos y tubos. */
  glow?: (model: Model) => void;
  /** Una zona sin abrir se ve apagada, pero reconocible. */
  open?: boolean;
  /** Los objetos bajos no necesitan proyectar sombra. */
  shadow?: boolean;
}

const LIT = { body: '#ffffff', glow: 1.35 };
const DIM = { body: '#c6c8dc', glow: 0.55 };

/** Modelo estático en uno o dos dibujos, con todos sus colores en los vértices. */
export function Solid({ paint, glow, open = true, shadow = true }: Props) {
  const geometry = useDisposable(() => {
    const build = (draw: (model: Model) => void) => {
      const model = new Model();
      draw(model);
      return model.build();
    };
    return { body: build(paint), ...(glow && { glow: build(glow) }) };
  }, [paint, glow]);
  const look = open ? LIT : DIM;
  const glowColor = useMemo(() => new Color().setScalar(look.glow), [look]);
  return (
    <>
      <mesh geometry={geometry.body} castShadow={shadow} receiveShadow>
        <meshStandardMaterial vertexColors color={look.body} roughness={0.78} metalness={0.05} />
      </mesh>
      {geometry.glow && (
        <mesh geometry={geometry.glow}>
          <meshBasicMaterial vertexColors color={glowColor} toneMapped={false} />
        </mesh>
      )}
    </>
  );
}

interface SignProps {
  text: string;
  font?: string;
  color: string;
  size: readonly [number, number];
  position: [number, number, number];
  open?: boolean;
}

/** Rótulo con el nombre, pintado por código. */
export function Sign({ text, font = '"Chakra Petch"', color, size, position, open = true }: SignProps) {
  const [width, height] = size;
  const texture = useDisposable(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = Math.round((1024 * height) / width);
    const ctx = canvas.getContext('2d')!;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Monoton solo tiene un grosor: forzar la negrita le borraría las líneas.
    const weight = font === 'Monoton' ? 400 : 700;
    let px = canvas.height * 0.74;
    ctx.font = `${weight} ${px}px ${font}, sans-serif`;
    px *= Math.min(1, 960 / ctx.measureText(text).width);
    ctx.font = `${weight} ${px}px ${font}, sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(text, 512, canvas.height * 0.54);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  }, [text, font, color, width, height]);
  const shine = useMemo(() => new Color().setScalar(open ? 1.3 : 0.75), [open]);
  return (
    <mesh position={position}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} color={shine} transparent toneMapped={false} />
    </mesh>
  );
}
