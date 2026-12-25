import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  CurvePath,
  CylinderGeometry,
  ExtrudeGeometry,
  LineCurve3,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Model } from '../../../core/Model';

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

export const BODY_WIDTH = 0.66;
const PANEL = 0.035;
/** Pantalla y tablero de mandos, inclinados como el perfil. */
export const SCREEN = { at: [0, 1.25, 0.136], turn: [-0.273, 0, 0] } as const;
const DECK = { at: [0, 0.952, 0.332], turn: [0.367, 0, 0] } as const;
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

const body = extrude(toShape(PROFILE), BODY_WIDTH);
const side = extrude(toShape(outline(0.05)), PANEL);
const trims = [buildTrim(-1), buildTrim(1)];
/** Los dos laterales ilustrados. */
export const sideArt = mergeGeometries([buildSideArt(-1), buildSideArt(1)]);

const BUTTONS = ['#ff3d5a', '#ffd23f', '#22e6ff', '#4dff9d'];
const flat = (width: number, height: number) => new PlaneGeometry(width, height);

/** Todo lo que recibe luz en una máquina, en un solo dibujo. */
export function paintCabinet(m: Model, color: string) {
  m.add(body.clone(), '#221a40');
  for (const x of [-1, 1]) m.add(side.clone(), '#1a1232', [x * (BODY_WIDTH / 2 + PANEL / 2), 0, 0]);
  m.group(DECK.at, DECK.turn, (deck) => {
    deck.add(flat(BODY_WIDTH - 0.02, 0.27), '#1d1438', [0, 0.002, 0], [-Math.PI / 2, 0, 0]);
    deck.add(new CylinderGeometry(0.009, 0.009, 0.08, 8), '#c8c8d8', [-0.17, 0.04, 0]);
    deck.add(new SphereGeometry(0.026, 18, 14), color, [-0.17, 0.092, 0]);
  });
  m.add(new BoxGeometry(0.3, 0.36, 0.014), '#2a2440', [0, 0.4, 0.328]);
}

/** Lo que no recibe luz: perfiles de neón, botones, ranuras y el marco negro de la pantalla. */
export function paintCabinetGlow(m: Model, color: string) {
  for (const trim of trims) m.add(trim.clone(), color);
  m.group(SCREEN.at, SCREEN.turn, (screen) => screen.add(flat(BODY_WIDTH, 0.51), '#05030c'));
  m.group(DECK.at, DECK.turn, (deck) =>
    BUTTONS.forEach((button, i) =>
      deck.add(new CylinderGeometry(0.024, 0.027, 0.022, 18), new Color(button).multiplyScalar(0.5), [
        0.06 + (i % 2) * 0.09 + i * 0.012,
        0.012,
        i < 2 ? -0.045 : 0.045,
      ]),
    ),
  );
  for (const x of [-0.06, 0.06]) m.add(new BoxGeometry(0.05, 0.07, 0.008), new Color(color).multiplyScalar(0.6), [x, 0.47, 0.338]);
}
