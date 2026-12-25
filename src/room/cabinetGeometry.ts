import {
  BufferGeometry,
  CurvePath,
  ExtrudeGeometry,
  LineCurve3,
  Shape,
  ShapeGeometry,
  TubeGeometry,
  Vector3,
} from 'three';

/** Perfil del mueble visto de lado, en metros: [fondo hacia el jugador, altura]. */
const PROFILE: readonly (readonly [number, number])[] = [
  [-0.4, 0],
  [0.32, 0],
  [0.32, 0.75],
  [0.46, 0.82],
  [0.46, 0.9],
  [0.2, 1.0],
  [0.06, 1.5],
  [0.34, 1.56],
  [0.36, 1.8],
  [-0.28, 1.8],
  [-0.4, 1.62],
];

const BODY_WIDTH = 0.66;
const PANEL = 0.035;
export const HALF_WIDTH = BODY_WIDTH / 2 + PANEL;

/** Los paneles laterales sobresalen del cuerpo, como en los muebles de verdad. */
function outline(grow: number) {
  const points = PROFILE.map(([z, y]) => [z * (1 + grow) + 0.012, (y - 0.9) * (1 + grow / 2) + 0.9]);
  return points as [number, number][];
}

function toShape(points: readonly (readonly [number, number])[]) {
  const shape = new Shape();
  points.forEach(([z, y], i) => (i === 0 ? shape.moveTo(z, y) : shape.lineTo(z, y)));
  shape.closePath();
  return shape;
}

function extrude(shape: Shape, width: number): BufferGeometry {
  return new ExtrudeGeometry(shape, { depth: width, bevelEnabled: false })
    .translate(0, 0, -width / 2)
    .rotateY(-Math.PI / 2);
}

function buildSideArt(direction: 1 | -1): BufferGeometry {
  const geometry = new ShapeGeometry(toShape(outline(0.05)));
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (position.getX(i) + 0.45) / 0.95, position.getY(i) / 1.85);
  }
  geometry.rotateY(-Math.PI / 2);
  return geometry.translate(direction * (HALF_WIDTH + 0.002), 0, 0);
}

function buildTrim(direction: 1 | -1): BufferGeometry {
  const points = outline(0.05).map(([z, y]) => new Vector3(direction * HALF_WIDTH, y, z));
  const path = new CurvePath<Vector3>();
  // El tramo pegado al suelo no lleva luz.
  for (let i = 1; i < points.length; i++) {
    path.add(new LineCurve3(points[i]!, points[(i + 1) % points.length]!));
  }
  return new TubeGeometry(path as never, 160, 0.011, 6, false);
}

export const cabinetGeometry = {
  body: extrude(toShape(PROFILE), BODY_WIDTH),
  side: extrude(toShape(outline(0.05)), PANEL),
  artLeft: buildSideArt(-1),
  artRight: buildSideArt(1),
  trimLeft: buildTrim(-1),
  trimRight: buildTrim(1),
};
export { BODY_WIDTH, PANEL };
