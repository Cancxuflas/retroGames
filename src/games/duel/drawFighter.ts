import type { Fighter } from './fighter';
import type { Pose } from './poses';
import type { Character } from './roster';

interface Point {
  x: number;
  y: number;
}

const TORSO = 43;
const ARM = [23, 23] as const;
const LEG = [33, 34] as const;
const OUTLINE = '#0a0616';

const step = (from: Point, angle: number, length: number): Point => {
  const rad = (angle * Math.PI) / 180;
  return { x: from.x + Math.sin(rad) * length, y: from.y + Math.cos(rad) * length };
};

/** Cinemática directa: de los ángulos de la pose a los puntos del esqueleto. */
function skeleton(pose: Pose) {
  const { spin } = pose;
  const hip = { x: 0, y: 0 };
  const chest = step(hip, 180 - pose.lean - spin, TORSO);
  const head = step(chest, 180 - pose.lean - pose.head - spin, 21);
  const limb = (from: Point, [a, b]: readonly [number, number], [la, lb]: readonly [number, number]) => {
    const joint = step(from, a - spin, la);
    return [from, joint, step(joint, b - spin, lb)] as const;
  };
  const shoulder = step(chest, -pose.lean - spin, 5);
  const bones = {
    hip,
    chest,
    head,
    frontArm: limb({ x: shoulder.x + 4, y: shoulder.y }, pose.frontArm, ARM),
    backArm: limb({ x: shoulder.x - 5, y: shoulder.y }, pose.backArm, ARM),
    frontLeg: limb({ x: 4, y: 0 }, pose.frontLeg, LEG),
    backLeg: limb({ x: -5, y: 0 }, pose.backLeg, LEG),
  };
  // El punto más bajo del cuerpo descansa siempre en el suelo.
  const lowest = Math.max(
    bones.frontLeg[2].y + 7,
    bones.backLeg[2].y + 7,
    hip.y + 13,
    chest.y + 15,
    head.y + 13,
  );
  return { bones, lift: -lowest };
}

function capsule(ctx: CanvasRenderingContext2D, a: Point, b: Point, ra: number, rb: number) {
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  ctx.beginPath();
  ctx.arc(a.x, a.y, ra, angle + Math.PI / 2, angle - Math.PI / 2);
  ctx.arc(b.x, b.y, rb, angle - Math.PI / 2, angle + Math.PI / 2);
  ctx.closePath();
}

function shade(hex: string, amount: number): string {
  const value = Number.parseInt(hex.slice(1), 16);
  const channel = (shift: number) => {
    const base = (value >> shift) & 255;
    const next = amount < 0 ? base * (1 + amount) : base + (255 - base) * amount;
    return Math.round(next);
  };
  return `rgb(${channel(16)} ${channel(8)} ${channel(0)})`;
}

export interface Look {
  /** Pinta la silueta de un solo color: estelas y destello al recibir un golpe. */
  silhouette?: string;
  time: number;
}

/** Dibuja al personaje con los pies en el origen, mirando a la derecha. */
export function drawBody(
  ctx: CanvasRenderingContext2D,
  character: Character,
  pose: Pose,
  { silhouette, time }: Look,
) {
  const { bones, lift } = skeleton(pose);
  const bulk = character.head === 'mask' ? 1.28 : character.head === 'robot' ? 1.16 : 1;
  const slim = character.head === 'bob' || character.head === 'hood' ? 0.88 : 1;
  const width = bulk * slim;
  const color = (hex: string, amount = 0) => silhouette ?? (amount ? shade(hex, amount) : hex);

  const part = (a: Point, b: Point, ra: number, rb: number, hex: string, dark = 0) => {
    capsule(ctx, a, b, ra * width, rb * width);
    ctx.fillStyle = color(hex, dark);
    ctx.fill();
    if (silhouette) return;
    ctx.lineWidth = 2;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    // Luz de contorno: une al personaje con los neones del escenario.
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const side = Math.cos(angle) >= 0 ? -1 : 1;
    const nx = -Math.sin(angle) * side;
    const ny = Math.cos(angle) * side;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = shade(hex, dark < 0 ? 0.12 : 0.42);
    ctx.beginPath();
    ctx.moveTo(a.x + nx * ra * width * 0.55, a.y + ny * ra * width * 0.55);
    ctx.lineTo(b.x + nx * rb * width * 0.55, b.y + ny * rb * width * 0.55);
    ctx.stroke();
  };

  const bareArms = character.head === 'mask' || character.head === 'mohawk';
  const sleeve = bareArms ? character.skin : character.top;
  const arm = ([from, elbow, hand]: readonly [Point, Point, Point], dark: number) => {
    part(from, elbow, 8.5, 6.5, sleeve, dark);
    part(elbow, hand, 6.5, 5.5, bareArms ? character.skin : character.top, dark);
    const cuff = { x: hand.x * 0.7 + elbow.x * 0.3, y: hand.y * 0.7 + elbow.y * 0.3 };
    part(cuff, hand, 6.5, 8.5, character.glove, dark);
  };
  const leg = ([from, knee, foot]: readonly [Point, Point, Point], dark: number) => {
    part(from, knee, 11, 8, character.trousers, dark);
    part(knee, foot, 8, 5.5, character.trousers, dark);
    const shin = { x: foot.x * 0.65 + knee.x * 0.35, y: foot.y * 0.65 + knee.y * 0.35 };
    part(shin, foot, 6.8, 6.5, character.glove, dark - 0.25);
    const dx = foot.x - knee.x;
    const dy = foot.y - knee.y;
    const length = Math.hypot(dx, dy) || 1;
    // La puntera es perpendicular a la espinilla.
    part(foot, { x: foot.x + (dy / length) * 9, y: foot.y - (dx / length) * 9 }, 6, 4.5, character.glove, dark - 0.25);
  };

  ctx.save();
  ctx.translate(0, lift);
  if (character.head === 'hood') drawScarf(ctx, bones.chest, color(character.energy, -0.15), time);
  arm(bones.backArm, -0.38);
  leg(bones.backLeg, -0.32);
  drawTorso(ctx, character, bones.hip, bones.chest, width, part, silhouette);
  leg(bones.frontLeg, 0);
  drawHead(ctx, character, bones.head, pose.lean + pose.head + pose.spin, color, silhouette, time);
  arm(bones.frontArm, 0);
  ctx.restore();
}

type Part = (a: Point, b: Point, ra: number, rb: number, hex: string, dark?: number) => void;

function drawTorso(
  ctx: CanvasRenderingContext2D,
  character: Character,
  hip: Point,
  chest: Point,
  width: number,
  part: Part,
  silhouette?: string,
) {
  part(hip, chest, 11.5, 15, character.top);
  if (silhouette) return;
  const angle = Math.atan2(chest.y - hip.y, chest.x - hip.x) + Math.PI / 2;
  ctx.save();
  ctx.translate(hip.x, hip.y);
  ctx.rotate(angle);
  ctx.scale(width, 1);
  switch (character.head) {
    case 'bob':
      // Chaqueta abierta con un rayo.
      ctx.fillStyle = '#0d1433';
      ctx.beginPath();
      ctx.moveTo(2, -50);
      ctx.lineTo(13, -46);
      ctx.lineTo(10, -4);
      ctx.lineTo(4, -4);
      ctx.fill();
      ctx.fillStyle = character.glove;
      ctx.beginPath();
      for (const [x, y] of [[9, -42], [4, -28], [8, -28], [5, -14], [12, -31], [8, -31]] as const) {
        ctx.lineTo(x, y);
      }
      ctx.fill();
      break;
    case 'mask':
      ctx.strokeStyle = shade(character.skin, -0.35);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(6, -40, 8, 0.2, 2.6);
      ctx.moveTo(8, -26);
      ctx.lineTo(8, -8);
      ctx.moveTo(3, -20);
      ctx.lineTo(12, -20);
      ctx.stroke();
      break;
    case 'hood':
      ctx.strokeStyle = character.energy;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-10, -48);
      ctx.lineTo(11, -14);
      ctx.moveTo(12, -46);
      ctx.lineTo(-6, -10);
      ctx.stroke();
      break;
    case 'mohawk':
      ctx.fillStyle = character.skin;
      ctx.beginPath();
      ctx.moveTo(3, -52);
      ctx.lineTo(13, -46);
      ctx.lineTo(9, -10);
      ctx.fill();
      ctx.fillStyle = character.energy;
      for (let i = 0; i < 4; i++) ctx.fillRect(-9 + (i % 2) * 5, -44 + i * 9, 3, 3);
      break;
    case 'robot':
      ctx.fillStyle = '#1b2638';
      ctx.beginPath();
      ctx.arc(5, -34, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = character.energy;
      ctx.shadowBlur = 14;
      ctx.fillStyle = character.energy;
      ctx.beginPath();
      ctx.arc(5, -34, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
  }
  ctx.restore();
  // Cinturón
  ctx.save();
  ctx.translate(hip.x, hip.y);
  ctx.rotate(angle);
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(-12 * width, -8, 24 * width, 8);
  ctx.fillStyle = character.glove;
  ctx.fillRect(-11 * width, -7, 22 * width, 5);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(4 * width, -8, 6, 7);
  ctx.restore();
}

function drawScarf(ctx: CanvasRenderingContext2D, neck: Point, color: string, time: number) {
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (const [length, width, phase] of [[46, 8, 0], [36, 6, 1.4]] as const) {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(neck.x - 4, neck.y - 8);
    ctx.bezierCurveTo(
      neck.x - length * 0.4,
      neck.y - 16 + Math.sin(time * 5 + phase) * 6,
      neck.x - length * 0.7,
      neck.y + 6 + Math.sin(time * 5 + phase + 1) * 8,
      neck.x - length,
      neck.y - 2 + Math.sin(time * 5 + phase + 2) * 11,
    );
    ctx.stroke();
  }
}

function drawHead(
  ctx: CanvasRenderingContext2D,
  character: Character,
  at: Point,
  tilt: number,
  color: (hex: string, amount?: number) => string,
  silhouette: string | undefined,
  time: number,
) {
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate((tilt * Math.PI) / 180);
  ctx.lineWidth = 2;
  ctx.strokeStyle = OUTLINE;
  const shape = (hex: string, path: () => void, amount = 0) => {
    ctx.beginPath();
    path();
    ctx.fillStyle = color(hex, amount);
    ctx.fill();
    if (!silhouette) ctx.stroke();
  };

  if (character.head === 'robot') {
    shape(character.skin, () => ctx.roundRect(-12, -14, 25, 27, 6));
    shape(character.trousers, () => ctx.roundRect(-15, -5, 6, 11, 2));
    if (!silhouette) {
      ctx.fillStyle = '#10202a';
      ctx.fillRect(0, -7, 14, 9);
      ctx.fillStyle = character.energy;
      ctx.fillRect(3 + Math.sin(time * 4) * 2, -5, 7, 4);
      ctx.fillStyle = shade(character.skin, -0.4);
      for (let i = 0; i < 3; i++) ctx.fillRect(3 + i * 3.4, 6, 2, 5);
    }
    ctx.restore();
    return;
  }

  // Melena por detrás de la cara.
  if (character.head === 'bob') {
    shape(character.hair, () => ctx.ellipse(-4, 0, 14, 16, 0, 0, Math.PI * 2), -0.25);
  }
  shape(character.skin, () => {
    ctx.moveTo(-10, -4);
    ctx.quadraticCurveTo(-9, -14, 2, -14);
    ctx.quadraticCurveTo(12, -13, 12, -3);
    ctx.lineTo(13.5, 2);
    ctx.lineTo(11, 3);
    ctx.quadraticCurveTo(11, 12, 5, 12.5);
    ctx.quadraticCurveTo(-7, 11, -10, -4);
  });

  if (character.head === 'bob') {
    shape(character.hair, () => {
      ctx.moveTo(13, -5);
      ctx.quadraticCurveTo(13, -18, -2, -18);
      ctx.quadraticCurveTo(-18, -16, -17, 6);
      ctx.lineTo(-9, 13);
      ctx.quadraticCurveTo(-3, 4, -3, -5);
      ctx.quadraticCurveTo(5, -4, 13, -5);
    });
  } else if (character.head === 'mask') {
    shape(character.trousers, () => {
      ctx.moveTo(-11, 6);
      ctx.quadraticCurveTo(-14, -16, 1, -16);
      ctx.quadraticCurveTo(14, -15, 13, -1);
      ctx.lineTo(6, 3);
      ctx.lineTo(4, 11);
      ctx.quadraticCurveTo(-6, 12, -11, 6);
    });
    for (const side of [-1, 1]) {
      shape('#fff1cf', () => {
        ctx.moveTo(side * 6 - 1, -14);
        ctx.quadraticCurveTo(side * 16, -16, side * 15, -25);
        ctx.quadraticCurveTo(side * 6, -21, side * 1 - 1, -15);
      });
    }
  } else if (character.head === 'hood') {
    shape(character.hair, () => {
      ctx.moveTo(12, -8);
      ctx.quadraticCurveTo(8, -20, -4, -18);
      ctx.quadraticCurveTo(-19, -14, -15, 10);
      ctx.lineTo(2, 15);
      ctx.lineTo(1, -6);
      ctx.closePath();
    });
    shape(character.trousers, () => {
      ctx.moveTo(0, 1);
      ctx.lineTo(14, 1);
      ctx.lineTo(10, 13);
      ctx.lineTo(0, 13);
      ctx.closePath();
    });
  } else {
    shape(character.hair, () => {
      ctx.moveTo(9, -12);
      for (let i = 0; i < 5; i++) {
        const a = -0.95 - i * 0.52;
        const flame = 28 + Math.sin(time * 9 + i) * 1.6;
        ctx.lineTo(Math.cos(a) * flame - 1, Math.sin(a) * flame + 2);
        ctx.lineTo(Math.cos(a - 0.26) * 16 - 1, Math.sin(a - 0.26) * 16);
      }
      ctx.lineTo(-9, -6);
      ctx.quadraticCurveTo(0, -14, 9, -12);
    });
    if (!silhouette) {
      ctx.fillStyle = shade(character.skin, -0.55);
      ctx.beginPath();
      ctx.moveTo(-1, 6);
      ctx.quadraticCurveTo(6, 7, 11, 5);
      ctx.quadraticCurveTo(10, 15, 4, 14);
      ctx.fill();
    }
  }
  if (!silhouette) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(4, -5, 6, 4);
    ctx.fillStyle = '#12081f';
    ctx.fillRect(7, -5, 3, 4);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(2, -8);
    ctx.lineTo(11, -6);
    ctx.stroke();
  }
  ctx.restore();
}

/** Coloca a un luchador en pantalla con su sombra, su reflejo y sus estelas. */
export function drawFighter(
  ctx: CanvasRenderingContext2D,
  fighter: Fighter,
  camera: number,
  floor: number,
  time: number,
) {
  const { character } = fighter;
  const place = (x: number, y: number, flip: 1 | -1, paint: () => void) => {
    ctx.save();
    ctx.translate(x - camera, floor - y * flip);
    ctx.scale(fighter.facing * character.scale, character.scale * flip);
    paint();
    ctx.restore();
  };
  const height = Math.max(0, fighter.y);

  ctx.save();
  ctx.globalAlpha = 0.2;
  place(fighter.x, height, -1, () => drawBody(ctx, character, fighter.pose, { time }));
  ctx.restore();
  ctx.fillStyle = `rgb(0 0 0 / ${0.5 - Math.min(0.3, height / 500)})`;
  ctx.beginPath();
  ctx.ellipse(fighter.x - camera, floor + 2, 44 * character.scale - height * 0.08, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  fighter.trail.forEach((ghost, i) => {
    ctx.save();
    ctx.globalAlpha = 0.12 + i * 0.09;
    place(ghost.x, Math.max(0, ghost.y), 1, () =>
      drawBody(ctx, character, ghost.pose, { silhouette: character.energy, time }),
    );
    ctx.restore();
  });
  const flash = fighter.flash > 2 ? '#ffffff' : undefined;
  place(fighter.x, height, 1, () =>
    drawBody(ctx, character, fighter.pose, { silhouette: flash, time }),
  );
}
