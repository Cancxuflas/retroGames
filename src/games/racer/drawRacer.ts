import { GAME_FONT } from '../../engine/draw';
import { createLayer, noise } from '../../engine/layer';
import { LANDSCAPE } from '../../engine/types';
import { type Car, MAX_SPEED, type Racer } from './racer';
import { carSprite, paintSportsCar, propSprite, type Sprite } from './sprites';
import { ROAD, SEGMENT, type Segment, type Zone, ZONE_SEGMENTS, ZONES } from './track';

const { width: W, height: H } = LANDSCAPE;
const HORIZON = 206;
const CAMERA_HEIGHT = 1080;
/** Distancia focal para un campo de visión de 80 grados. */
const DEPTH = 1 / Math.tan((40 * Math.PI) / 180);
const PLAYER_Z = CAMERA_HEIGHT * DEPTH;
const VIEW = 190;
const TOP_KMH = 292;
const PLAYER_COLOR = '#ff2f6e';

interface Edge {
  x: number;
  y: number;
  /** Media carretera en píxeles. */
  w: number;
  scale: number;
}
interface Slice {
  segment: Segment;
  near: Edge;
  far: Edge;
  /** Lo que quede por debajo de esta línea lo tapa una cuesta más cercana. */
  clip: number;
  haze: number;
}

function project(worldX: number, worldY: number, dz: number): Edge {
  const scale = DEPTH / dz;
  return {
    x: W / 2 + (scale * worldX * W) / 2,
    y: HORIZON - (scale * worldY * H) / 2,
    w: (scale * ROAD * W) / 2,
    scale,
  };
}

export function drawRacer(ctx: CanvasRenderingContext2D, race: Racer) {
  ctx.save();
  if (race.shake > 0.4) {
    ctx.translate(Math.sin(race.time * 83) * race.shake * 0.5, Math.cos(race.time * 71) * race.shake * 0.5);
  }
  drawBackground(ctx, race);
  const slices = layOutRoad(race);
  for (const slice of slices) drawRoad(ctx, slice);
  drawThings(ctx, race, slices);
  ctx.restore();
  if (race.boosting || race.drafting) drawSpeedLines(ctx, race);
  drawHud(ctx, race);
}

function layOutRoad(race: Racer): Slice[] {
  const base = race.segmentAt(race.z);
  const inside = (race.z % SEGMENT) / SEGMENT;
  const under = race.segmentAt(race.z + PLAYER_Z);
  const ahead = ((race.z + PLAYER_Z) % SEGMENT) / SEGMENT;
  const cameraY = under.y0 + (under.y1 - under.y0) * ahead + CAMERA_HEIGHT;
  const cameraX = race.x * ROAD;

  const slices: Slice[] = [];
  let bend = 0;
  let turn = -base.curve * inside;
  let clip = H;
  for (let n = 0; n < VIEW; n++) {
    const segment = race.track[base.index + n];
    if (!segment) break;
    const dz = (n - inside) * SEGMENT;
    const near = project(bend - cameraX, segment.y0 - cameraY, Math.max(1, dz));
    const far = project(bend + turn - cameraX, segment.y1 - cameraY, Math.max(1, dz + SEGMENT));
    bend += turn;
    turn += segment.curve;
    if (dz <= SEGMENT * 0.6) continue;
    const distance = n / VIEW;
    slices.push({ segment, near, far, clip, haze: Math.min(1, distance ** 2.2 * 1.15) });
    clip = Math.min(clip, far.y);
  }
  return slices;
}

function quad(
  ctx: CanvasRenderingContext2D,
  a: Edge,
  b: Edge,
  from: number,
  to: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(a.x + a.w * from, a.y + 1.6);
  ctx.lineTo(a.x + a.w * to, a.y + 1.6);
  ctx.lineTo(b.x + b.w * to, b.y);
  ctx.lineTo(b.x + b.w * from, b.y);
  ctx.fill();
}

/** Recorta el borde cercano de un tramo a la altura visible. */
function trim(near: Edge, far: Edge, clip: number): Edge {
  if (near.y <= clip) return near;
  const t = (near.y - clip) / (near.y - far.y);
  return {
    x: near.x + (far.x - near.x) * t,
    y: clip,
    w: near.w + (far.w - near.w) * t,
    scale: near.scale,
  };
}

function drawRoad(ctx: CanvasRenderingContext2D, { segment, near: full, far, clip, haze }: Slice) {
  // Tramo oculto tras un cambio de rasante.
  if (far.y >= full.y || far.y >= clip) return;
  const near = trim(full, far, clip);
  const zone = ZONES[segment.zone]!;
  const band = Math.floor(segment.index / 3) % 2;
  const bottom = near.y + 0.6;
  ctx.fillStyle = zone.ground[band]!;
  ctx.fillRect(-20, far.y, W + 40, bottom - far.y);
  if (zone.water) {
    quad(ctx, near, far, -60, -1.95, band ? zone.water : '#3a8fd0');
    quad(ctx, near, far, -1.95, -1.88, '#fff3e0');
  }
  if (zone.horizon === 'grid') {
    for (const x of [-9, -6, -3.6, -2.2, 2.2, 3.6, 6, 9]) quad(ctx, near, far, x, x + 0.03, '#5a3dff');
    if (segment.index % 6 === 0) quad(ctx, near, far, -60, 60, '#2a1c8a');
  }
  quad(ctx, near, far, -1.13, 1.13, zone.rumble[band]!);
  quad(ctx, near, far, -1, 1, zone.road[band]!);
  quad(ctx, near, far, -0.97, -0.945, zone.line);
  quad(ctx, near, far, 0.945, 0.97, zone.line);
  if (band) {
    for (const lane of [-1 / 3, 1 / 3]) quad(ctx, near, far, lane - 0.014, lane + 0.014, zone.line);
  }
  const local = segment.index % ZONE_SEGMENTS;
  if (segment.index > 3 && local < 2) quad(ctx, near, far, -1, 1, '#5dff9b');
  if (haze > 0.02) {
    ctx.globalAlpha = haze;
    ctx.fillStyle = zone.haze;
    ctx.fillRect(-20, far.y, W + 40, bottom - far.y);
    ctx.globalAlpha = 1;
  }
}

function drawSprite(
  ctx: CanvasRenderingContext2D,
  { image, width, height }: Sprite,
  x: number,
  y: number,
  scale: number,
  clip: number,
) {
  const w = (width * scale * W) / 2;
  const h = (height * scale * W) / 2;
  const top = y - h;
  const visible = Math.min(h, clip - top);
  if (visible <= 0 || w < 1 || x + w / 2 < -20 || x - w / 2 > W + 20) return;
  const part = visible / h;
  ctx.drawImage(image, 0, 0, image.width, image.height * part, x - w / 2, top, w, visible);
}

function drawThings(ctx: CanvasRenderingContext2D, race: Racer, slices: Slice[]) {
  const bySegment = new Map<number, Car[]>();
  for (const car of race.cars) {
    const index = Math.floor(car.z / SEGMENT);
    const list = bySegment.get(index);
    if (list) list.push(car);
    else bySegment.set(index, [car]);
  }
  const playerIndex = Math.floor((race.z + PLAYER_Z) / SEGMENT);
  let playerDrawn = false;

  // De lejos a cerca, para que cada cosa tape a lo que tiene detrás.
  for (let i = slices.length - 1; i >= 0; i--) {
    const { segment, near, far, clip, haze } = slices[i]!;
    if (!playerDrawn && segment.index <= playerIndex) {
      drawPlayer(ctx, race);
      playerDrawn = true;
    }
    ctx.globalAlpha = Math.min(1, (1 - haze) * 1.6);
    for (const prop of segment.props) {
      const art = propSprite(prop.kind, prop.variant);
      drawSprite(ctx, art, near.x + near.w * prop.x, near.y, near.scale, clip);
    }
    for (const car of bySegment.get(segment.index) ?? []) {
      const t = (car.z % SEGMENT) / SEGMENT;
      const scale = near.scale + (far.scale - near.scale) * t;
      const x = near.x + (far.x - near.x) * t + (near.w + (far.w - near.w) * t) * car.x;
      const y = near.y + (far.y - near.y) * t;
      const art = carSprite(car.kind, car.color);
      if (y < clip) {
        ctx.fillStyle = 'rgb(0 0 0 / .4)';
        ctx.beginPath();
        ctx.ellipse(x, y, (art.width * scale * W) / 4, art.height * scale * 26, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      drawSprite(ctx, art, x, y, scale, clip);
    }
    ctx.globalAlpha = 1;
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, race: Racer) {
  const ratio = race.speedRatio;
  const y = HORIZON + H / 2 - 4;
  const bounce = Math.sin(race.time * 46) * ratio * (Math.abs(race.x) > 1 ? 4 : 0.9);
  const curve = race.segmentAt(race.z).curve;
  const turn = Math.max(-1, Math.min(1, race.steer * 0.8 + race.drift * 0.6 + curve * 0.05));

  ctx.save();
  ctx.translate(W / 2, y + bounce);
  ctx.fillStyle = 'rgb(0 0 0 / .5)';
  ctx.beginPath();
  ctx.ellipse(0, -1, 92, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  if (race.spin > 0) ctx.rotate(Math.sin(race.spin * 16) * 0.16);
  ctx.rotate(turn * 0.035 + race.drift * 0.05);
  ctx.transform(1, turn * 0.03, race.drift * 0.1, 1, 0, 0);

  if (race.drift || Math.abs(race.x) > 1) drawDust(ctx, race);
  if (race.boosting) {
    ctx.save();
    ctx.shadowColor = '#22e6ff';
    ctx.shadowBlur = 24;
    for (const x of [-28, 28]) {
      const flame = 30 + noise(Math.floor(race.time * 60) + x) * 26;
      for (const [w, color, part] of [[11, '#22e6ff', 1], [6, '#ffffff', 0.6]] as const) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x - w, -11);
        ctx.quadraticCurveTo(x, -11 + flame * part * 1.6, x + w, -11);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  paintSportsCar(ctx, { color: PLAYER_COLOR, braking: race.braking, turn });
  ctx.restore();
}

function drawDust(ctx: CanvasRenderingContext2D, race: Racer) {
  const color = race.drift ? '#f2ecff' : ZONES[race.zone]!.ground[1];
  for (let i = 0; i < 12; i++) {
    const age = (race.time * 2.6 + i / 12) % 1;
    const side = i % 2 ? 1 : -1;
    const away = race.drift ? -race.drift * age * 60 : 0;
    ctx.globalAlpha = (1 - age) * 0.42;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(side * 62 + away + (noise(i) - 0.5) * 30, -6 - age * 26, 7 + age * 20, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSpeedLines(ctx: CanvasRenderingContext2D, race: Racer) {
  ctx.save();
  ctx.strokeStyle = race.boosting ? '#aef6ff' : '#ffffff';
  ctx.globalAlpha = race.boosting ? 0.6 : 0.28;
  ctx.lineWidth = 2;
  ctx.beginPath();
  const tick = Math.floor(race.time * 30);
  for (let i = 0; i < 26; i++) {
    const a = noise(i * 3.3 + tick) * Math.PI * 2;
    const from = 230 + noise(i + tick * 1.7) * 90;
    const cos = Math.cos(a);
    const sin = Math.sin(a) * 0.8;
    ctx.moveTo(W / 2 + cos * from, H / 2 + sin * from);
    ctx.lineTo(W / 2 + cos * (from + 90), H / 2 + sin * (from + 90));
  }
  ctx.stroke();
  ctx.restore();
}

interface Backdrop {
  sky: HTMLCanvasElement;
  far: HTMLCanvasElement;
  near: HTMLCanvasElement;
}
const backdrops = new Map<string, Backdrop>();
const LAP = W * 2;
const BASE = HORIZON + 34;

/** Perfil que encaja consigo mismo al repetirse cada LAP píxeles. */
function ridge(x: number, seed: number, rough: number): number {
  const t = (x / LAP) * Math.PI * 2;
  let sum = 0;
  for (let k = 1; k <= rough; k++) sum += Math.sin(t * k * 3 + noise(seed + k) * 9) / k;
  return sum;
}

function fillRidge(ctx: CanvasRenderingContext2D, color: string, y: number, size: number, seed: number, rough: number) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, BASE);
  for (let x = 0; x <= LAP; x += 4) ctx.lineTo(x, y - (ridge(x, seed, rough) + 1.2) * size);
  ctx.lineTo(LAP, BASE);
  ctx.fill();
}

function buildBackdrop(zone: Zone): Backdrop {
  const night = zone.horizon === 'city' || zone.horizon === 'grid' || zone.horizon === 'peaks';
  const sky = createLayer(W, BASE, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, BASE);
    zone.sky.forEach((color, i) => gradient.addColorStop([0, 0.55, 1][i]!, color));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, BASE);
    if (night) {
      for (let i = 0; i < 120; i++) {
        ctx.fillStyle = `rgb(255 255 255 / ${0.25 + noise(i) * 0.7})`;
        ctx.fillRect(noise(i * 2.1) * W, noise(i * 3.7) * 170, 1.7, 1.7);
      }
    }
    if (zone.horizon === 'peaks') {
      // Aurora boreal
      ctx.globalCompositeOperation = 'lighter';
      for (let band = 0; band < 3; band++) {
        for (let x = 0; x < W; x += 5) {
          const y = 46 + band * 22 + Math.sin(x * 0.014 + band * 2) * 24;
          const veil = ctx.createLinearGradient(0, y, 0, y + 84);
          veil.addColorStop(0, 'rgb(90 255 190 / 0)');
          veil.addColorStop(0.3, band === 1 ? 'rgb(150 90 255 / .3)' : 'rgb(70 255 180 / .3)');
          veil.addColorStop(1, 'rgb(90 255 190 / 0)');
          ctx.fillStyle = veil;
          ctx.fillRect(x, y, 5, 84);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  });

  const far = createLayer(LAP, BASE, (ctx) => {
    const big = zone.horizon === 'peaks' ? 26 : 84;
    ctx.save();
    ctx.shadowColor = zone.sun;
    ctx.shadowBlur = 60;
    const light = ctx.createLinearGradient(0, 80, 0, 230);
    light.addColorStop(0, '#ffffff');
    light.addColorStop(0.4, zone.sun);
    light.addColorStop(1, night ? '#22e6ff' : '#ff5f7e');
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(LAP * 0.25, zone.horizon === 'peaks' ? 60 : 156, big, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (zone.horizon !== 'peaks') {
      // Franjas que recortan el sol, al estilo de los ochenta.
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 7; i++) ctx.fillRect(LAP * 0.25 - 160, 146 + i * 13, 320, 2 + i * 1.1);
      ctx.globalCompositeOperation = 'source-over';
    }
    if (zone.horizon === 'dunes') fillRidge(ctx, '#8f3a3a', 200, 17, 5, 2);
    if (zone.horizon === 'peaks') fillRidge(ctx, '#1f5a78', 176, 34, 9, 7);
    if (zone.horizon === 'sea') fillRidge(ctx, '#8a4a94', 206, 9, 3, 4);
  });

  const near = createLayer(LAP, BASE, (ctx) => {
    if (zone.horizon === 'dunes') fillRidge(ctx, '#a8482f', 222, 11, 21, 3);
    if (zone.horizon === 'peaks') {
      fillRidge(ctx, '#e6f7ff', 204, 26, 31, 9);
      fillRidge(ctx, '#4a90a8', 216, 25, 31, 9);
    }
    if (zone.horizon === 'sea') {
      ctx.fillStyle = '#3a6fb0';
      ctx.fillRect(0, HORIZON - 6, LAP, 40);
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = `rgb(255 230 180 / ${0.2 + noise(i) * 0.5})`;
        ctx.fillRect(noise(i * 1.9) * LAP, HORIZON - 4 + noise(i * 4.1) * 30, 8 + noise(i * 2) * 26, 1.6);
      }
    }
    if (zone.horizon === 'city' || zone.horizon === 'grid') {
      const grid = zone.horizon === 'grid';
      for (let x = 0, i = 0; x < LAP; i++) {
        const w = Math.min(LAP - x, 24 + noise(i * 1.3) * 40);
        const h = 24 + noise(i * 2.7) ** 2 * 118;
        ctx.fillStyle = grid ? '#120b46' : '#0e0830';
        ctx.fillRect(x, BASE - h - 20, w, h + 20);
        for (let wy = BASE - h - 12; wy < BASE - 20; wy += 8) {
          for (let wx = x + 5; wx < x + w - 5; wx += 7) {
            if (noise(wx * 1.1 + wy * 3.3) < 0.55) continue;
            ctx.fillStyle = grid ? '#4b7bff' : noise(wx + wy) > 0.8 ? '#ff7be5' : '#ffd98a';
            ctx.fillRect(wx, wy, 3, 4);
          }
        }
        ctx.fillStyle = i % 3 ? '#22e6ff' : '#ff4df0';
        ctx.fillRect(x, BASE - h - 20, w, 1.6);
        x += w + noise(i) * 6;
      }
    }
  });
  return { sky, far, near };
}

function drawBackground(ctx: CanvasRenderingContext2D, race: Racer) {
  const local = race.z / SEGMENT - race.zone * ZONE_SEGMENTS;
  paintBackdrop(ctx, race, race.zone);
  // El paisaje siguiente aparece poco a poco antes del punto de control.
  const arriving = (local - (ZONE_SEGMENTS - 260)) / 260;
  if (arriving > 0 && race.zone < ZONES.length - 1) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, arriving);
    paintBackdrop(ctx, race, race.zone + 1);
    ctx.restore();
  }
}

function paintBackdrop(ctx: CanvasRenderingContext2D, race: Racer, index: number) {
  const zone = ZONES[index]!;
  let layers = backdrops.get(zone.name);
  if (!layers) backdrops.set(zone.name, (layers = buildBackdrop(zone)));
  ctx.fillStyle = zone.haze;
  ctx.fillRect(-20, BASE - 2, W + 40, H);
  ctx.drawImage(layers.sky, -20, -20, W + 40, BASE + 20);
  for (const [layer, speed] of [[layers.far, 9], [layers.near, 26]] as const) {
    const shift = (((race.heading * speed) % LAP) + LAP) % LAP;
    ctx.drawImage(layer, -shift, 0, LAP, BASE);
    if (shift > W) ctx.drawImage(layer, LAP - shift, 0, LAP, BASE);
  }
}

function label(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  size: number,
  color = '#ffffff',
  align: CanvasTextAlign = 'left',
) {
  ctx.font = `700 ${size}px ${GAME_FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, size * 0.18);
  ctx.strokeStyle = '#0a0616';
  ctx.strokeText(value, x, y);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function drawHud(ctx: CanvasRenderingContext2D, race: Racer) {
  const seconds = Math.ceil(race.timeLeft);
  const urgent = seconds <= 10 && Math.floor(race.time * 6) % 2 === 0;
  label(ctx, 'Tiempo', W / 2, 18, 15, '#ffd84d', 'center');
  label(ctx, String(seconds), W / 2, 48, 46, urgent ? '#ff5a4d' : '#ffffff', 'center');
  label(ctx, `${race.position}.º`, 16, 34, 40);
  label(ctx, `de ${race.cars.filter((c) => c.kind === 'rival').length + 1}`, 74, 42, 17);
  label(ctx, race.score.toLocaleString('es-ES'), W - 16, 24, 24, '#ffffff', 'right');
  label(ctx, ZONES[race.zone]!.name, W - 16, 50, 15, '#ffd84d', 'right');

  // Recorrido completo con una marca por punto de control
  const trackWidth = W - 32;
  ctx.fillStyle = 'rgb(10 6 22 / .7)';
  ctx.fillRect(16, 78, trackWidth, 5);
  ctx.fillStyle = PLAYER_COLOR;
  ctx.fillRect(16, 78, trackWidth * Math.min(1, race.z / race.length), 5);
  ctx.fillStyle = '#ffffff';
  for (let i = 1; i <= ZONES.length; i++) {
    ctx.fillRect(15 + (trackWidth * i) / ZONES.length, 75, 2, 11);
  }

  const kmh = Math.round((race.speed / MAX_SPEED) * TOP_KMH);
  label(ctx, String(kmh), W - 66, H - 32, 44, race.boosting ? '#7df4ff' : '#ffffff', 'right');
  label(ctx, 'km/h', W - 14, H - 25, 17, '#ffffff', 'right');

  label(ctx, race.drafting ? 'Rebufo' : 'Turbo', 16, H - 42, 16, race.drafting ? '#5dff9b' : '#7df4ff');
  for (let i = 0; i < 10; i++) {
    const on = race.turbo * 10 > i + 0.2;
    ctx.fillStyle = on ? (race.boosting ? '#ffffff' : '#22e6ff') : 'rgb(10 6 22 / .75)';
    ctx.beginPath();
    ctx.moveTo(18 + i * 15, H - 14);
    ctx.lineTo(24 + i * 15, H - 30);
    ctx.lineTo(36 + i * 15, H - 30);
    ctx.lineTo(30 + i * 15, H - 14);
    ctx.fill();
  }

  if (race.phase === 'countdown') {
    const count = 3 - Math.floor(race.clock);
    const pop = 1 + Math.max(0, 0.25 - (race.clock % 1)) * 3;
    ctx.save();
    ctx.translate(W / 2, 190);
    ctx.scale(pop, pop);
    ctx.shadowColor = '#ff4df0';
    ctx.shadowBlur = 26;
    label(ctx, String(count), 0, 0, 110, '#fff6df', 'center');
    ctx.restore();
  }
  if (race.notice) {
    const big = race.notice.time > 1.4 || race.phase !== 'race';
    label(ctx, race.notice.text, W / 2, 122, big ? 36 : 27, race.notice.color, 'center');
  }
}
