/**
 * Lo repetible del circuito sale de este ruido y no del azar de la partida:
 * así el trazado es siempre el mismo y se puede aprender.
 */
import { noise } from '../../engine/layer';

export const SEGMENT = 200;
/** Mitad del ancho de la carretera. Las posiciones laterales van de -1 a 1. */
export const ROAD = 2000;

export type PropKind =
  | 'palm'
  | 'bush'
  | 'umbrella'
  | 'lamp'
  | 'tower'
  | 'billboard'
  | 'cactus'
  | 'rock'
  | 'pine'
  | 'pylon'
  | 'ring'
  | 'arrow'
  | 'gantry';

export interface Prop {
  kind: PropKind;
  /** Centro del objeto en anchos de media carretera. */
  x: number;
  variant: number;
}

export interface Zone {
  name: string;
  sky: readonly [string, string, string];
  horizon: 'sea' | 'city' | 'dunes' | 'peaks' | 'grid';
  sun: string;
  ground: readonly [string, string];
  road: readonly [string, string];
  rumble: readonly [string, string];
  line: string;
  /** Color hacia el que se funde la distancia. */
  haze: string;
  water?: string;
  props: readonly PropKind[];
  curves: number;
  hills: number;
  traffic: number;
}

export const ZONES: readonly Zone[] = [
  {
    name: 'Costa Coral',
    sky: ['#2a1a6e', '#d1478f', '#ffb45e'],
    horizon: 'sea',
    sun: '#ffe9a8',
    ground: ['#e8a766', '#dd985a'],
    road: ['#5a4a66', '#544560'],
    rumble: ['#ff4d6d', '#fff3e0'],
    line: '#fff3e0',
    haze: '#f08a72',
    water: '#2f7fc4',
    props: ['palm', 'palm', 'umbrella', 'bush', 'palm'],
    curves: 2.6,
    hills: 14,
    traffic: 9,
  },
  {
    name: 'Ciudad Neón',
    sky: ['#050318', '#1a0f55', '#8a2fd0'],
    horizon: 'city',
    sun: '#ff7be5',
    ground: ['#14102e', '#100c26'],
    road: ['#24203f', '#201c38'],
    rumble: ['#22e6ff', '#1a2a55'],
    line: '#ff4df0',
    haze: '#3a1a86',
    props: ['tower', 'lamp', 'tower', 'billboard', 'lamp'],
    curves: 3.4,
    hills: 10,
    traffic: 13,
  },
  {
    name: 'Desierto Rojo',
    sky: ['#3a1238', '#c4492f', '#ffcf6b'],
    horizon: 'dunes',
    sun: '#fff0b8',
    ground: ['#c4632f', '#b75a2a'],
    road: ['#5e4038', '#573a33'],
    rumble: ['#ffd23f', '#5a1f1a'],
    line: '#ffe9b0',
    haze: '#e58a4a',
    props: ['cactus', 'rock', 'cactus', 'bush', 'rock'],
    curves: 3.8,
    hills: 30,
    traffic: 12,
  },
  {
    name: 'Sierra Aurora',
    sky: ['#04122e', '#0f4f6b', '#7dffd0'],
    horizon: 'peaks',
    sun: '#eafff6',
    ground: ['#cfe4f2', '#bdd5e8'],
    road: ['#3b4a63', '#364459'],
    rumble: ['#ff5a4d', '#f4fbff'],
    line: '#f4fbff',
    haze: '#5fb0b8',
    props: ['pine', 'pine', 'rock', 'pine', 'lamp'],
    curves: 4.6,
    hills: 44,
    traffic: 13,
  },
  {
    name: 'Autopista Orbital',
    sky: ['#02010f', '#120a4a', '#22e6ff'],
    horizon: 'grid',
    sun: '#ff4df0',
    ground: ['#0a0628', '#0d0834'],
    road: ['#171040', '#1b134a'],
    rumble: ['#ff4df0', '#22e6ff'],
    line: '#22e6ff',
    haze: '#1a2a8a',
    props: ['pylon', 'pylon', 'ring', 'pylon', 'billboard'],
    curves: 4.8,
    hills: 36,
    traffic: 16,
  },
];

export interface Segment {
  index: number;
  zone: number;
  curve: number;
  /** Altura al principio y al final del tramo. */
  y0: number;
  y1: number;
  props: Prop[];
}

export const ZONE_SEGMENTS = 2000;
export const FINISH = ZONES.length * ZONE_SEGMENTS;
/** Recta tras la meta para que el coche frene sin que se acabe la carretera. */
const RUN_OFF = 420;

export function buildTrack(): Segment[] {
  const segments: Segment[] = [];
  let height = 0;
  ZONES.forEach((zone, z) => {
    const end = (z + 1) * ZONE_SEGMENTS;
    for (let part = 0; segments.length < end; part++) {
      const seed = z * 100 + part;
      const calm = part === 0;
      const hold = 25 + Math.floor(noise(seed + 0.3) * 60);
      const ease = 28;
      const length = Math.min(hold + ease * 2, end - segments.length);
      const straight = calm || noise(seed + 0.7) < 0.28;
      const side = noise(seed + 0.9) < 0.5 ? -1 : 1;
      const bend = straight ? 0 : side * zone.curves * (0.45 + noise(seed + 0.1) * 0.75);
      // Las cuestas tienden a compensarse para no alejarse del nivel del mar.
      const slope = calm ? 0 : (noise(seed + 0.5) - 0.5 - height / 9000) * zone.hills * 100;
      const start = height;
      for (let i = 0; i < length; i++) {
        const into = Math.min(1, i / ease, (length - i) / ease);
        const curve = bend * smooth(into);
        const y0 = height;
        height = start + slope * smooth((i + 1) / length);
        segments.push({ index: segments.length, zone: z, curve, y0, y1: height, props: [] });
      }
    }
  });
  for (let i = 0; i < RUN_OFF; i++) {
    segments.push({
      index: segments.length,
      zone: ZONES.length - 1,
      curve: 0,
      y0: height,
      y1: height,
      props: [],
    });
  }
  segments.forEach((segment) => decorate(segment));
  return segments;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

function decorate(segment: Segment) {
  const { index } = segment;
  const zone = ZONES[segment.zone]!;
  const local = index % ZONE_SEGMENTS;
  if (local === 0 && index > 0) {
    // El último arco es la meta.
    segment.props.push({ kind: 'gantry', x: 0, variant: index / ZONE_SEGMENTS });
    return;
  }
  // Paneles de aviso por fuera de las curvas cerradas.
  if (Math.abs(segment.curve) > 2.6 && index % 9 === 0) {
    segment.props.push({ kind: 'arrow', x: segment.curve > 0 ? -1.28 : 1.28, variant: Math.sign(segment.curve) });
  }
  if (index % 6 !== 0) return;
  const pick = Math.floor(noise(index * 1.7) * zone.props.length);
  const kind = zone.props[pick]!;
  if (kind === 'ring') {
    if (index % 48 === 0) segment.props.push({ kind, x: 0, variant: index % 2 });
    return;
  }
  for (const side of [-1, 1]) {
    if (noise(index * 2.9 + side) < 0.3) continue;
    const near = kind === 'tower' ? 2.7 : kind === 'billboard' ? 1.95 : 1.4;
    const spread = kind === 'lamp' || kind === 'pylon' ? 0 : noise(index * 5.3 + side) * 1.8;
    // En la costa, a la izquierda está el mar.
    if (zone.water && side === -1 && near + spread > 1.75) continue;
    segment.props.push({
      kind,
      x: side * (near + spread),
      variant: Math.floor(noise(index * 7.1 + side) * 3),
    });
  }
}
