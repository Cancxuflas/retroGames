import {
  Bone,
  BufferAttribute,
  type BufferGeometry,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  ShaderMaterial,
  Skeleton,
  SkinnedMesh,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { type Bone as Segment, BONES, type Pose, solve, STAND } from './pose';
import { ball, blend, egg, limb, mesh, type Shape } from './sculpt';
import { add, cross, dot, scale, sub, unit, type V } from './vec';

/** Grosor de cada hueso en sus dos extremos. */
const THICKNESS: Record<string, readonly [number, number]> = {
  loin: [0.064, 0.072],
  ribs: [0.072, 0.074],
  neck: [0.062, 0.047],
  arm: [0.036, 0.025],
  forearm: [0.024, 0.0185],
  hand: [0.0175, 0.0165],
  thigh: [0.05, 0.036],
  shank: [0.033, 0.0175],
  foot: [0.0165, 0.0165],
  tail: [0.018, 0.0125],
};
const thickness = (name: string) => THICKNESS[name.replace(/[LR]$|\d+$/, '')]!;

const axis = [new Vector3(), new Vector3(), new Vector3()] as const;

/** Orientación y posición de un hueso a partir de su tramo. */
function frame({ from, to, right }: Segment, out: Matrix4): Matrix4 {
  const forward = unit(sub(to, from));
  const side = unit(sub(right, scale(forward, dot(right, forward))));
  const up = cross(forward, side);
  axis[0].set(...side);
  axis[1].set(...up);
  axis[2].set(...forward);
  return out.makeBasis(...axis).setPosition(...from);
}

const REST = solve(STAND);

const clamp = (x: number) => Math.max(0, Math.min(1, x));

/**
 * Una parte del cuerpo con la piel repartida solo entre sus huesos. Tronco, patas y cola
 * van por separado y se hunden unos en otros: así ninguna pata arruga el lomo al doblarse.
 */
function sculptPart(names: readonly string[], melt: number, extras: readonly Shape[], cell: number, softness: number): BufferGeometry {
  const parts = names.map((name) => {
    const { from, to } = REST[BONES.indexOf(name as never)]!;
    const [r0, r1] = thickness(name);
    // El cuello termina antes del centro de la cabeza, o asomaría por la frente.
    const end = name === 'neck' ? add(from, scale(sub(to, from), 0.72)) : to;
    return { index: BONES.indexOf(name as never), from, to, r0, r1, shape: limb(from, end, r0, r1) };
  });
  const shape: Shape = (p) => {
    let d = 1;
    for (const part of parts) d = blend(d, part.shape(p), melt);
    for (const extra of extras) d = blend(d, extra(p), 0.03);
    return d;
  };
  const min: V = [1, 1, 1];
  const max: V = [-1, -1, -1];
  for (const { from, to } of parts) for (const p of [from, to]) for (let i = 0; i < 3; i++) {
    min[i] = Math.min(min[i]!, p[i]! - 0.095);
    max[i] = Math.max(max[i]!, p[i]! + 0.095);
  }
  const geometry = mesh(shape, min, max, cell);

  const position = geometry.getAttribute('position');
  const skinIndex = new Uint16Array(position.count * 4);
  const skinWeight = new Float32Array(position.count * 4);
  const colors = new Float32Array(position.count * 3);
  const black = new Color('#0c0b0c');
  const russet = new Color('#2a150d');
  const tint = new Color();
  for (let i = 0; i < position.count; i++) {
    const p: V = [position.getX(i), position.getY(i), position.getZ(i)];
    const pull = parts
      .map(({ index, from, to, r0, r1 }) => [index, Math.max(0.3, (limb(from, to, 0, 0)(p) * 2) / (r0 + r1)) ** -softness] as const)
      .sort((x, y) => y[1] - x[1])
      .slice(0, 4);
    const total = pull.reduce((sum, [, w]) => sum + w, 0);
    pull.forEach(([bone, w], j) => {
      skinIndex[i * 4 + j] = bone;
      skinWeight[i * 4 + j] = w / total;
    });
    // Pecho y vientre rojizos, como se le ven a contraluz.
    const under = clamp((0.215 - p[1]) / 0.06) * clamp((p[1] - 0.1) / 0.06);
    const front = clamp((p[2] - 0.12) / 0.06) * clamp((0.29 - p[1]) / 0.06);
    tint.copy(black).lerp(russet, clamp(Math.max(under * 0.6, front * 0.75)));
    colors.set([tint.r, tint.g, tint.b], i * 3);
  }
  geometry.setAttribute('skinIndex', new BufferAttribute(skinIndex, 4));
  geometry.setAttribute('skinWeight', new BufferAttribute(skinWeight, 4));
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return geometry;
}

function sculptBody(): BufferGeometry {
  const chest = egg([0, 0.222, 0.12], [0.06, 0.068, 0.055]);
  const belly = egg([0, 0.212, -0.03], [0.062, 0.062, 0.12]);
  const rump = egg([0, 0.232, -0.16], [0.062, 0.062, 0.055]);
  const parts = [
    sculptPart(['loin', 'ribs', 'neck'], 0.05, [chest, belly, rump], 0.0095, 4),
    sculptPart(BONES.filter((name) => name.startsWith('tail')), 0.002, [], 0.0065, 2.5),
  ];
  for (const [side, x] of [['L', 1], ['R', -1]] as const) {
    const mitt = egg([x * 0.047, 0.016, 0.131], [0.0195, 0.0145, 0.026]);
    const foot = egg([x * 0.052, 0.016, -0.163], [0.0185, 0.0145, 0.029]);
    const { from, to } = REST[BONES.indexOf(`thigh${side}`)]!;
    const haunch = limb(add(from, scale(sub(to, from), 0.12)), add(from, scale(sub(to, from), 0.6)), 0.057, 0.047);
    parts.push(
      sculptPart([`arm${side}`, `forearm${side}`, `hand${side}`], 0.014, [mitt], 0.0068, 6),
      sculptPart([`thigh${side}`, `shank${side}`, `foot${side}`], 0.02, [haunch, foot], 0.0068, 6),
    );
  }
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return merged;
}

const EYE: V = [0.0268, 0.0065, 0.0425];
const EYE_RADIUS = 0.0172;

/** Cara ancha, de mofletes redondos: es lo que más distingue a Derek. */
function sculptHead(): BufferGeometry {
  const mirrored = (make: (x: 1 | -1) => Shape): Shape => {
    const [a, b] = [make(1), make(-1)];
    return (p) => Math.min(a(p), b(p));
  };
  const skull = egg([0, 0.009, -0.004], [0.061, 0.055, 0.056]);
  const cheeks = mirrored((x) => egg([x * 0.034, -0.017, 0.013], [0.034, 0.031, 0.035]));
  const brow = mirrored((x) => egg([x * 0.026, 0.026, 0.028], [0.022, 0.011, 0.02]));
  const muzzle = mirrored((x) => egg([x * 0.0125, -0.0225, 0.049], [0.0185, 0.0145, 0.0175]));
  const chin = ball([0, -0.036, 0.04], 0.0145);
  const bridge = limb([0, 0.012, 0.042], [0, -0.0095, 0.058], 0.0135, 0.0105);
  const sockets = mirrored((x) => ball([x * EYE[0], EYE[1], EYE[2] + 0.011], 0.0128));
  const ears = mirrored((x) => limb([x * 0.032, 0.026, -0.008], [x * 0.036, 0.037, -0.01], 0.021, 0.016));
  const head: Shape = (p) => {
    let d = blend(skull(p), cheeks(p), 0.026);
    d = blend(d, brow(p), 0.016);
    d = blend(d, muzzle(p), 0.013);
    d = blend(d, chin(p), 0.014);
    d = blend(d, bridge(p), 0.016);
    d = blend(d, ears(p), 0.014);
    return -blend(-d, sockets(p), 0.008);
  };
  const geometry = mesh(head, [-0.086, -0.07, -0.075], [0.086, 0.08, 0.085], 0.0045);
  paintAll(geometry, '#0d0c0c');
  return geometry;
}

function paintAll(geometry: BufferGeometry, color: string) {
  const { r, g, b } = new Color(color);
  const colors = new Float32Array(geometry.getAttribute('position').count * 3);
  for (let i = 0; i < colors.length; i += 3) colors.set([r, g, b], i);
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
}

/** Oreja: una hoja abombada. `inner` es la cara de dentro, algo más pequeña. */
function ear(inner: boolean): BufferGeometry {
  const geometry = new PlaneGeometry(1, 1, 12, 12);
  const position = geometry.getAttribute('position');
  const size = inner ? 0.8 : 1;
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) * 2;
    const v = position.getY(i) + 0.5;
    const width = 0.032 * (1 - v ** 1.7) ** 0.75 * size;
    const bulge = (1 - u * u) * 0.015 * (1 - v * 0.75);
    position.setXYZ(i, u * width, v * 0.07 * size + (inner ? 0.004 : 0), -bulge + (inner ? 0.0022 : 0));
  }
  geometry.computeVertexNormals();
  geometry.deleteAttribute('uv');
  paintAll(geometry, inner ? '#4a2c22' : '#0c0b0c');
  return geometry;
}

function whiskers(): BufferGeometry {
  const strands: BufferGeometry[] = [];
  const strand = (from: V, dir: V, size: number, drop: number, thick: number) => {
    const at = (t: number) => {
      const p = add(from, scale(dir, size * t));
      return new Vector3(p[0], p[1] - drop * t * t, p[2]);
    };
    strands.push(new TubeGeometry(new CatmullRomCurve3([at(0), at(0.5), at(1)]), 8, thick, 4));
  };
  for (const x of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const lift = 0.2 - i * 0.13;
      strand([x * 0.02, -0.018 - (i % 3) * 0.0035, 0.058 - (i % 2) * 0.004], unit([x, lift, 0.12 - i * 0.03]), 0.068 + (i % 3) * 0.012, 0.012 + i * 0.002, 0.00065);
    }
    for (let i = 0; i < 2; i++) strand([x * (0.022 + i * 0.006), 0.03, 0.043], unit([x * (0.35 + i * 0.3), 1, 0.35]), 0.034, 0.004, 0.0005);
  }
  const merged = mergeGeometries(strands);
  for (const part of strands) part.dispose();
  return merged;
}

/** Pelo corto: vetas finas y un contorno de luz que lo separa del fondo a oscuras. */
function furMaterial(uniforms: { rim: { value: number } }) {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.rim = uniforms.rim;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vRest;
        uniform float rim;
        float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float grain(vec3 p) {
          vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float hair = grain(vRest * vec3(760.0, 620.0, 130.0));
        diffuseColor.rgb *= 0.7 + hair * 0.85;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (hair - 0.5) * 0.35, 0.3, 1.0);')
      .replace('#include <opaque_fragment>', `float edge = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 2.2) * smoothstep(-0.25, 0.9, normal.y);
        outgoingLight += vec3(0.20, 0.235, 0.35) * edge * rim * (0.55 + hair * 0.7);
        #include <opaque_fragment>`);
  };
  return material;
}

const EYE_VERTEX = `varying vec3 vDir;
void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const EYE_FRAGMENT = `varying vec3 vDir;
uniform float open; uniform float pupil; uniform float glow; uniform float side; uniform vec2 look;
void main() {
  vec2 p = vDir.xy / max(vDir.z, 0.2);
  vec2 q = p - look;
  float r = length(q);
  // Verde lima por fuera y ámbar junto a la pupila.
  vec3 iris = mix(vec3(0.80, 0.50, 0.12), vec3(0.56, 0.74, 0.22), smoothstep(0.22, 0.62, r));
  iris = mix(iris, vec3(0.26, 0.36, 0.10), smoothstep(0.85, 1.25, r));
  float ray = sin(atan(q.y, q.x) * 26.0) * 0.5 + sin(atan(q.y, q.x) * 41.0 + 1.7) * 0.5;
  iris *= 0.92 + ray * 0.09;
  float slit = mix(0.09, 0.5, pupil) * (1.0 - pow(min(abs(q.y) / 0.72, 1.0), 2.0));
  float black = 1.0 - smoothstep(slit - 0.03, slit + 0.03, abs(q.x));
  vec3 color = mix(iris * glow, vec3(0.004), black);
  float shine = 1.0 - smoothstep(0.1, 0.17, length(p - vec2(-0.26, 0.34)));
  color += vec3(0.9) * shine * min(1.0, 0.35 + glow);
  // Párpados en almendra, con el rabillo exterior algo más alto.
  float tilt = p.x * side * 0.16;
  float top = tilt + open * (0.92 - 0.55 * p.x * p.x) - (1.0 - open) * 0.12;
  float bottom = tilt - open * (0.86 - 0.5 * p.x * p.x) - (1.0 - open) * 0.12;
  float seen = smoothstep(-0.04, 0.05, top - p.y) * smoothstep(-0.04, 0.05, p.y - bottom) * step(0.01, open);
  color *= 1.0 - 0.45 * smoothstep(0.35, 0.0, top - p.y);
  gl_FragColor = vec4(mix(vec3(0.017, 0.016, 0.018) * glow, color, seen), 1.0);
  #include <colorspace_fragment>
}`;

export interface CatLook {
  /** Apertura de los ojos, de 0 a 1. */
  eyes: number;
  /** Dilatación de las pupilas, de 0 a 1. */
  pupils: number;
  /** Cuánta luz hay, de 0 a 1. */
  light: number;
  mouth: number;
  /** Giro de las orejas hacia atrás. */
  ears: number;
}

type Disposable = { dispose: () => void };

/** Derek en 3D. Se esculpe una vez y luego solo se mueven sus huesos. */
export class CatModel {
  readonly group = new Group();
  private readonly owned = new Set<Disposable>();
  private readonly bones: Bone[];
  private readonly head = new Group();
  private readonly ears: Group[] = [];
  private readonly mouth = new Group();
  private readonly eyes: ShaderMaterial[] = [];
  private readonly rim = { value: 1 };

  constructor() {
    const fur = this.own(furMaterial({ rim: this.rim }));
    const inverses = REST.map((segment) => frame(segment, new Matrix4()).invert());
    this.bones = REST.map(() => {
      const bone = new Bone();
      bone.matrixAutoUpdate = false;
      return bone;
    });
    const body = new SkinnedMesh(this.own(sculptBody()), fur);
    body.add(...this.bones);
    body.bind(this.own(new Skeleton(this.bones, inverses)), new Matrix4());
    // Los límites se calculan en reposo; con cada postura cambiarían.
    body.frustumCulled = false;
    this.group.add(body, this.head);

    this.head.add(new Mesh(this.own(sculptHead()), fur));
    const outer = this.own(ear(false));
    const inner = this.own(ear(true));
    const skin = this.own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: DoubleSide }));
    const shell = this.own(furMaterial({ rim: this.rim }));
    shell.side = DoubleSide;
    for (const x of [1, -1]) {
      const pivot = new Group();
      pivot.position.set(x * 0.0365, 0.03, -0.004);
      pivot.rotation.set(-0.12, x * 0.42, -x * 0.42);
      pivot.add(new Mesh(outer, shell), new Mesh(inner, skin));
      this.ears.push(pivot);

      const material = this.own(
        new ShaderMaterial({
          vertexShader: EYE_VERTEX,
          fragmentShader: EYE_FRAGMENT,
          uniforms: { open: { value: 1 }, pupil: { value: 0.4 }, glow: { value: 1 }, side: { value: x }, look: { value: [0, 0] } },
          toneMapped: false,
        }),
      );
      this.eyes.push(material);
      const eye = new Mesh(this.own(new SphereGeometry(EYE_RADIUS, 28, 20)), material);
      eye.position.set(x * EYE[0], EYE[1], EYE[2]);
      eye.rotation.set(-0.06, x * 0.38, 0);
      this.head.add(pivot, eye);
    }
    const nose = new Mesh(
      this.own(new SphereGeometry(0.0074, 16, 12).scale(1.15, 0.72, 0.7)),
      this.own(new MeshStandardMaterial({ color: '#2b2423', roughness: 0.35 })),
    );
    nose.position.set(0, -0.0105, 0.0665);
    this.head.add(nose, new Mesh(this.own(whiskers()), this.own(new MeshBasicMaterial({ color: '#5a5552' }))));

    // Boca: solo se ve al maullar. Con sus colmillos.
    const gum = new Mesh(this.own(new SphereGeometry(0.0125, 16, 12)), this.own(new MeshStandardMaterial({ color: '#c4606a', roughness: 0.5 })));
    gum.scale.set(1, 1, 0.55);
    const tooth = this.own(new ConeGeometry(0.0016, 0.007, 8).rotateX(Math.PI));
    const ivory = this.own(new MeshStandardMaterial({ color: '#fff6e0', roughness: 0.4 }));
    this.mouth.add(gum);
    for (const x of [-1, 1]) {
      const fang = new Mesh(tooth, ivory);
      fang.position.set(x * 0.0065, 0.006, 0.0068);
      this.mouth.add(fang);
    }
    this.mouth.position.set(0, -0.034, 0.0545);
    this.head.add(this.mouth);

    // El puntero usa un volumen aparte: probar cada triángulo sería trabajo perdido.
    this.group.traverse((part) => (part.raycast = () => {}));
  }

  private own<T extends Disposable>(item: T): T {
    this.owned.add(item);
    return item;
  }

  update(pose: Pose, look: CatLook) {
    solve(pose).forEach((segment, i) => {
      frame(segment, this.bones[i]!.matrix);
      this.bones[i]!.matrixWorldNeedsUpdate = true;
    });
    this.head.position.set(...pose.head);
    this.head.rotation.set(pose.face[1], pose.face[0], pose.face[2], 'YXZ');
    this.ears.forEach((pivot, i) => {
      const x = i === 0 ? 1 : -1;
      pivot.rotation.set(-0.12 - look.ears * 0.35, x * (0.42 + look.ears * 0.5), -x * (0.42 + look.ears * 0.45));
    });
    for (const { uniforms } of this.eyes) {
      uniforms.open!.value = look.eyes;
      uniforms.pupil!.value = look.pupils;
      uniforms.glow!.value = 0.62 + look.light * 0.45;
    }
    this.rim.value = 0.75 - look.light * 0.35;
    this.mouth.visible = look.mouth > 0.02;
    this.mouth.scale.set(0.75 + look.mouth * 0.25, Math.max(0.05, look.mouth), 1);
  }

  dispose() {
    for (const item of this.owned) item.dispose();
  }
}

