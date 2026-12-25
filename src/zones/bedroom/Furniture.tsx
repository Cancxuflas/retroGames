import type { Model } from '../../core/Model';
import { Solid } from '../../core/Solid';
import { BACK, CEILING_LAMP, COMPUTER, LEFT, ROOM, WINDOW } from './layout';

const { width: W, depth: D, height: H } = ROOM;
const OAK = '#b98556';
const DARK_OAK = '#8d6040';
const WALL = '#8c9fa8';
const CREAM = '#f2e8d8';

const shell = (m: Model) => {
  m.box([W + 0.3, 0.2, D + 0.3], [-0.15, -0.22, -0.15], '#3b3040');
  // Tarima: tablas largas con ligeras diferencias de tono.
  const tones = ['#b07d52', '#a87548', '#b98659', '#ac7a4e'];
  const plank = W / 16;
  for (let i = 0; i < 16; i++) {
    const cut = [0.35, 0.62, 0.48, 0.74][i % 4]!;
    const x = LEFT + (i + 0.5) * plank;
    for (const [length, z, tone] of [
      [D * cut, BACK + (D * cut) / 2, i],
      [D * (1 - cut), BACK + D * cut + (D * (1 - cut)) / 2, i + 2],
    ] as const) {
      m.box([plank - 0.008, 0.04, length - 0.008], [x, -0.04, z], tones[tone % 4]!, undefined, 0.004);
    }
  }
  // Pared del fondo, en cuatro piezas que dejan el hueco de la ventana.
  const z = BACK - 0.08;
  const right = -LEFT;
  const span = (x0: number, x1: number, y0: number, y1: number) =>
    m.box([x1 - x0, y1 - y0, 0.16], [(x0 + x1) / 2, y0, z], WALL, undefined, 0.002);
  span(LEFT - 0.16, WINDOW.left, 0, H);
  span(WINDOW.right, right, 0, H);
  span(WINDOW.left, WINDOW.right, 0, WINDOW.bottom);
  span(WINDOW.left, WINDOW.right, WINDOW.top, H);
  m.box([0.16, H, D], [LEFT - 0.08, 0, 0], '#96a8b0', undefined, 0.002);
  // Rodapié y remate
  m.box([W, 0.1, 0.03], [0, 0, BACK + 0.015], CREAM, undefined, 0.008);
  m.box([0.03, 0.1, D], [LEFT + 0.015, 0, 0], CREAM, undefined, 0.008);
  m.box([W + 0.2, 0.05, 0.2], [-0.06, H, z], CREAM);
  m.box([0.2, 0.05, D + 0.04], [LEFT - 0.08, H, 0], CREAM);
};

const windowFrame = (m: Model) => {
  const { left, right, bottom, top } = WINDOW;
  const x = (left + right) / 2;
  const w = right - left;
  const h = top - bottom;
  for (const y of [bottom - 0.04, top - 0.03]) m.box([w + 0.16, 0.07, 0.14], [x, y, BACK - 0.03], CREAM);
  for (const side of [left - 0.04, right + 0.04]) m.box([0.07, h + 0.05, 0.14], [side, bottom - 0.03, BACK - 0.03], CREAM);
  m.box([0.04, h, 0.05], [x, bottom, BACK - 0.05], CREAM, undefined, 0.01);
  m.box([w, 0.04, 0.05], [x, bottom + h * 0.62, BACK - 0.05], CREAM, undefined, 0.01);
  // Cortinas recogidas a los lados, con sus pliegues.
  m.cylinder(0.016, w + 0.95, [x + (w + 0.95) / 2, top + 0.16, BACK + 0.1], DARK_OAK, 0.016, 12, [0, 0, Math.PI / 2]);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const edge = side < 0 ? left - 0.36 : right + 0.36;
      m.cylinder(0.05, 1.72, [edge - side * i * 0.066, 0.76, BACK + 0.1 + (i % 2) * 0.025], i % 2 ? '#d98d6a' : '#cf8060', 0.042, 10);
    }
  }
  // Banco bajo la ventana, con cojines.
  m.box([1.5, 0.42, 0.52], [x, 0, BACK + 0.28], CREAM, undefined, 0.02);
  for (const drawer of [-0.37, 0.37]) {
    m.box([0.68, 0.28, 0.02], [x + drawer, 0.07, BACK + 0.545], '#e6d9c4', undefined, 0.01);
    m.box([0.14, 0.02, 0.02], [x + drawer, 0.2, BACK + 0.565], DARK_OAK, undefined, 0.008);
  }
  m.box([1.48, 0.09, 0.5], [x, 0.42, BACK + 0.28], '#5f8f88', undefined, 0.04);
  m.box([0.36, 0.34, 0.12], [x + 0.52, 0.5, BACK + 0.16], '#e3a857', [-0.25, -0.35, 0], 0.055);
};

const bed = (m: Model) => {
  const x = LEFT + 0.86;
  const z = BACK + 1.12;
  m.box([1.62, 1.05, 0.09], [x, 0, BACK + 0.07], OAK, undefined, 0.04);
  m.box([1.58, 0.26, 2.12], [x, 0.08, z], OAK, undefined, 0.03);
  for (const [a, b] of [[-0.7, -0.95], [0.7, -0.95], [-0.7, 0.98], [0.7, 0.98]] as const) {
    m.cylinder(0.035, 0.1, [x + a, 0, z + b], DARK_OAK);
  }
  m.box([1.48, 0.2, 2.02], [x, 0.32, z], CREAM, undefined, 0.08);
  // Edredón con el embozo doblado.
  m.box([1.62, 0.17, 1.42], [x, 0.41, z + 0.36], '#4f7f86', undefined, 0.08);
  m.box([1.63, 0.19, 0.3], [x, 0.42, z - 0.32], '#e9dcc6', undefined, 0.08);
  m.box([1.66, 0.12, 0.5], [x, 0.5, z + 0.74], '#d9984f', undefined, 0.055);
  for (const side of [-0.37, 0.37]) {
    m.box([0.62, 0.17, 0.4], [x + side, 0.5, BACK + 0.36], '#fbf5ea', [-0.28, side * 0.12, 0], 0.08);
  }
  m.box([0.38, 0.36, 0.13], [x + 0.08, 0.52, BACK + 0.62], '#cf8060', [-0.4, 0.15, 0], 0.06);
};

const nightstand = (m: Model) => {
  const x = -1.3;
  const z = BACK + 0.34;
  m.box([0.5, 0.42, 0.44], [x, 0.12, z], OAK, undefined, 0.02);
  m.box([0.44, 0.15, 0.02], [x, 0.34, z + 0.225], '#c9976a', undefined, 0.01);
  m.box([0.44, 0.15, 0.02], [x, 0.16, z + 0.225], '#c9976a', undefined, 0.01);
  for (const y of [0.41, 0.23]) m.ball(0.017, [x, y, z + 0.245], CREAM);
  for (const [a, b] of [[-0.2, -0.17], [0.2, -0.17], [-0.2, 0.17], [0.2, 0.17]] as const) {
    m.cylinder(0.02, 0.13, [x + a, 0, z + b], DARK_OAK);
  }
  m.box([0.15, 0.03, 0.2], [x + 0.13, 0.54, z + 0.11], '#8a4f5e', [0, 0.3, 0], 0.006);
};

const desk = (m: Model) => {
  const x = COMPUTER[0] - 0.05;
  const z = BACK + 0.42;
  m.box([1.9, 0.05, 0.78], [x, 0.71, z], OAK, undefined, 0.018);
  for (const a of [-0.88, 0.88]) {
    for (const b of [-0.32, 0.32]) m.box([0.05, 0.71, 0.05], [x + a, 0, z + b], '#3a3d4d', undefined, 0.01);
    m.box([0.04, 0.04, 0.62], [x + a, 0.08, z], '#3a3d4d', undefined, 0.01);
  }
  // Taza, cuaderno y bote de lápices.
  m.cylinder(0.04, 0.09, [x + 0.74, 0.76, z + 0.16], '#cf8060', 0.043);
  m.box([0.22, 0.018, 0.29], [x - 0.76, 0.76, z - 0.14], '#4b6fa8', [0, 0.2, 0], 0.005);
  m.cylinder(0.042, 0.11, [x + 0.78, 0.76, z - 0.2], '#5f8f88');
  const pencils: [string, number][] = [['#e3a857', 0.12], ['#cf8060', -0.14], ['#f2e8d8', 0.02]];
  pencils.forEach(([color, lean], i) =>
    m.cylinder(0.007, 0.17, [x + 0.765 + i * 0.015, 0.79, z - 0.2], color, 0.007, 8, [lean, 0, -lean]),
  );
  // Silla de escritorio, girada hacia la habitación: Derek se tumba en ella.
  const cx = COMPUTER[0] - 0.12;
  const cz = BACK + 1.28;
  const turn = -1.9;
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + 0.3;
    m.box([0.045, 0.035, 0.3], [cx + Math.sin(angle) * 0.15, 0.05, cz + Math.cos(angle) * 0.15], '#3a3d4d', [0, angle, 0], 0.012);
    m.ball(0.03, [cx + Math.sin(angle) * 0.29, 0.03, cz + Math.cos(angle) * 0.29], '#23252f');
  }
  m.cylinder(0.026, 0.36, [cx, 0.07, cz], '#8b8fa3');
  m.box([0.5, 0.09, 0.48], [cx, 0.42, cz], '#d9984f', [0, turn, 0], 0.04);
  const back = [cx + Math.sin(turn) * 0.24, cz + Math.cos(turn) * 0.24] as const;
  m.box([0.05, 0.3, 0.03], [back[0], 0.45, back[1]], '#3a3d4d', [0, turn, 0], 0.01);
  m.box([0.46, 0.46, 0.07], [back[0], 0.62, back[1]], '#d9984f', [0, turn, 0], 0.035);
};

const decor = (m: Model) => {
  // Alfombra de anillos.
  const rings: [number, string][] = [[1.18, '#cf8060'], [1.06, CREAM], [0.86, '#5f8f88'], [0.7, CREAM], [0.38, '#e3a857']];
  rings.forEach(([radius, color], i) => m.cylinder(radius, 0.012 + i * 0.002, [0.1, 0, 0.55], color, radius, 56));
  // Baldas con libros y una consola antigua, sobre el escritorio.
  const books = ['#cf8060', '#4b6fa8', '#e3a857', '#5f8f88', '#8a4f5e', CREAM, '#6d7fb0'];
  const shelf = (x: number, y: number, width: number) => {
    m.box([width, 0.035, 0.24], [x, y, BACK + 0.13], OAK, undefined, 0.01);
    for (const side of [-1, 1]) m.box([0.025, 0.1, 0.18], [x + side * (width / 2 - 0.12), y - 0.1, BACK + 0.1], DARK_OAK, undefined, 0.006);
  };
  const row = (x: number, y: number, count: number, first: number) => {
    let at = x;
    for (let i = 0; i < count; i++) {
      const thick = 0.03 + ((i * 7 + first) % 4) * 0.008;
      const tall = 0.19 + ((i * 5 + first) % 5) * 0.017;
      m.box([thick, tall, 0.15], [at + thick / 2, y, BACK + 0.13], books[(i + first) % books.length]!, undefined, 0.005);
      at += thick + 0.003;
    }
  };
  shelf(1.75, 1.62, 1.1);
  row(1.28, 1.655, 9, 0);
  m.box([0.26, 0.07, 0.17], [1.98, 1.655, BACK + 0.13], '#d8d4cc', undefined, 0.015);
  m.box([0.12, 0.02, 0.06], [1.98, 1.725, BACK + 0.12], '#4b4f68', undefined, 0.005);
  shelf(2.4, 2.06, 1);
  row(2.45, 2.095, 9, 3);
  m.cylinder(0.055, 0.1, [2.08, 2.095, BACK + 0.13], '#cf8060', 0.07);
  for (const [a, b, r] of [[0, 0.17, 0.075], [-0.06, 0.13, 0.05], [0.06, 0.12, 0.055]] as const) m.ball(r, [2.08 + a, 2.095 + b, BACK + 0.14], '#5f9f70');
  // Láminas geométricas sobre la cama, en la pared izquierda.
  const frame = (z: number, y: number, w: number, h: number, back: string) => {
    m.box([0.03, h, w], [LEFT + 0.016, y, z], DARK_OAK, undefined, 0.006);
    m.box([0.012, h - 0.06, w - 0.06], [LEFT + 0.03, y + 0.03, z], back, undefined, 0.003);
  };
  const disc = (z: number, y: number, r: number, color: string, lift = 0) =>
    m.cylinder(r, 0.006, [LEFT + 0.036 + lift, y, z], color, r, 32, [0, 0, -Math.PI / 2]);
  frame(-1.75, 1.45, 0.6, 0.8, '#26304d');
  disc(-1.75, 1.95, 0.15, '#f2d6a0');
  m.box([0.008, 0.2, 0.54], [LEFT + 0.04, 1.48, -1.75], '#cf8060', undefined, 0.002);
  frame(-0.95, 1.6, 0.5, 0.5, CREAM);
  disc(-1.02, 1.88, 0.12, '#5f8f88');
  disc(-0.86, 1.8, 0.1, '#e3a857', 0.004);
  // Puerta
  m.box([0.05, 2.14, 1.02], [LEFT + 0.02, 0, 1.65], CREAM, undefined, 0.01);
  m.box([0.05, 2.05, 0.86], [LEFT + 0.035, 0, 1.65], '#c9976a', undefined, 0.01);
  for (const y of [0.2, 1.12]) m.box([0.02, 0.74, 0.6], [LEFT + 0.06, y, 1.65], OAK, undefined, 0.01);
  m.ball(0.035, [LEFT + 0.1, 1.02, 1.3], '#e8c27a');
  // Planta grande junto al escritorio.
  m.cylinder(0.17, 0.34, [2.86, 0, 0.05], CREAM, 0.21);
  m.cylinder(0.19, 0.02, [2.86, 0.33, 0.05], '#4a3328');
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4;
    const lean = 0.28 + (i % 3) * 0.2;
    m.cone(0.065, 0.85 - (i % 3) * 0.12, [2.86 + Math.sin(angle) * 0.05, 0.32, 0.05 + Math.cos(angle) * 0.05], i % 2 ? '#4f8f66' : '#5fa377', 7, [Math.cos(angle) * lean, 0, -Math.sin(angle) * lean]);
  }
  // Cable de la luz del techo.
  m.cylinder(0.008, 0.62, [CEILING_LAMP[0], CEILING_LAMP[1] + 0.12, CEILING_LAMP[2]], '#3a3d4d', 0.008, 8);
};

export function Furniture() {
  return (
    <>
      {[shell, windowFrame, bed, nightstand, desk, decor].map((paint, i) => (
        <Solid key={i} paint={paint} />
      ))}
    </>
  );
}
