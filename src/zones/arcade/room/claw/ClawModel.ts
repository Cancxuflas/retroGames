import {
  AdditiveBlending,
  type BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  PlaneGeometry,
  Quaternion,
  type Texture,
  Vector3,
} from 'three';
import { build, type Model } from '../../../../core/Model';
import { reducedMotion } from '../../../../core/motion';
import type { Claw } from '../../../../games/claw/claw';
import { BOX, CHUTE, FINGER, fingerHeading, FINGERS, RAIL } from '../../../../games/claw/machine';
import { type PlushId, PLUSHES } from '../../../../plushes/kinds';
import { lightInBox, noBoxLight, plushMaterial } from '../../../../plushes/material';
import { COARSE, sculptPlush } from '../../../../plushes/sculpt';
import { INNER_LAYER } from '../layout';
import {
  FRONT, paintBody, paintBridge, paintCable, paintChrome, paintFinger, paintHub, paintInside, paintLamps, paintStick, paintTrolley, paintTubes, TRAY,
} from './body';
import { backdropTexture, marqueeTexture, posterTexture } from './textures';

/** Los que caben a la vista en el cajón de los premios. */
const TRAY_SIZE = 2;
const UP = new Vector3(0, 1, 0);
const ONE = new Vector3(1, 1, 1);
const FACING = new Quaternion().setFromAxisAngle(UP, 0.25);

/** La máquina entera, en centímetros; `update` la pone como diga la partida. */
export class ClawModel {
  readonly group = new Group();
  private readonly owned: { dispose: () => void }[] = [];
  private readonly light = noBoxLight();
  private readonly plushes = new Map<PlushId, InstancedMesh>();
  private readonly bridge = new Group();
  private readonly trolley: Object3D;
  private readonly cable: Object3D;
  private readonly pincer = new Group();
  private readonly fingers: Object3D[] = [];
  private readonly stick: Object3D;
  private readonly button: Object3D;
  private readonly buttonLight: MeshStandardMaterial;
  private readonly tubes: MeshBasicMaterial;
  private readonly signs: MeshBasicMaterial[];
  private pending: PlushId[] = PLUSHES.map(({ id }) => id);
  /** Segundos desde que cayó cada premio. */
  private falls: number[] = [];
  private readonly matrix = new Matrix4();
  private readonly at = new Vector3();
  private readonly turn = new Quaternion();

  constructor(env: Texture) {
    const { light } = this;
    light.strength.value = 1;
    const paint = this.own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.1, envMap: env, envMapIntensity: 0.45 }));
    const chrome = this.own(lightInBox(new MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.85, envMap: env, envMapIntensity: 1 }), light));
    const inside = this.own(lightInBox(new MeshStandardMaterial({ vertexColors: true, roughness: 0.7, envMap: env, envMapIntensity: 0.2 }), light));
    const glowing = this.own(new MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
    this.tubes = this.own(new MeshBasicMaterial({ vertexColors: true, toneMapped: false }));

    this.add(this.group, paintBody, paint, false);
    this.add(this.group, paintChrome, chrome);
    this.add(this.group, paintInside, inside);
    this.add(this.group, paintLamps, glowing);
    this.add(this.group, paintTubes, this.tubes, false);
    const backdrop = this.own(lightInBox(new MeshStandardMaterial({ map: this.own(backdropTexture()), roughness: 0.8 }), light));
    this.plane([BOX.x * 2 + 1, BOX.height], [0, BOX.height / 2, -BOX.z], backdrop);

    const marquee = this.own(new MeshBasicMaterial({ map: this.own(marqueeTexture()), toneMapped: false }));
    const poster = this.own(new MeshBasicMaterial({ map: this.own(posterTexture()), toneMapped: false }));
    this.plane([60, 17.6], [0, BOX.height + 14, FRONT + 0.1], marquee, false);
    this.plane([26, 32.5], [4, -48, FRONT + 0.1], poster, false);
    this.signs = [marquee, poster];

    this.group.add(this.bridge);
    this.bridge.position.y = RAIL;
    this.add(this.bridge, paintBridge, chrome);
    this.trolley = this.add(this.bridge, paintTrolley, inside);
    this.cable = this.add(this.group, paintCable, inside);
    this.group.add(this.pincer);
    this.add(this.pincer, paintHub, chrome);
    const finger = this.own(build(paintFinger));
    const [r0, y0] = FINGER[0]!;
    for (let i = 0; i < FINGERS; i++) {
      const holder = new Group();
      holder.rotation.y = -fingerHeading(i);
      const part = this.mesh(finger, chrome);
      part.position.set(r0, y0, 0);
      holder.add(part);
      this.pincer.add(holder);
      this.fingers.push(part);
    }

    // Mandos sobre el panel, con su misma inclinación.
    const panel = new Group();
    panel.position.set(0, -13, FRONT + 6);
    panel.rotation.x = 0.2;
    this.group.add(panel);
    this.stick = this.add(panel, paintStick, paint);
    this.stick.position.set(-9, 6.6, 0);
    this.buttonLight = this.own(new MeshStandardMaterial({ color: '#ff3d6e', emissive: '#ff2a5c', roughness: 0.25, envMap: env, envMapIntensity: 0.6 }));
    this.button = this.mesh(this.own(new CylinderGeometry(2.4, 2.7, 1.8, 28)), this.buttonLight);
    panel.add(this.button);
    const side = this.mesh(this.own(new CylinderGeometry(1.1, 1.3, 1.4, 20)), this.own(new MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffb01f', emissiveIntensity: 0.5, roughness: 0.3 })));
    side.position.set(23, 7.6, 0);
    panel.add(side);

    const cloth = this.own(plushMaterial(light));
    for (const { id, count } of PLUSHES) {
      const herd = new InstancedMesh(sculptPlush(id, COARSE), cloth, count + TRAY_SIZE);
      herd.frustumCulled = false;
      herd.layers.set(INNER_LAYER);
      this.plushes.set(id, herd);
      this.group.add(herd);
      this.own({ dispose: () => (herd.geometry.dispose(), herd.dispose()) });
    }
    this.buildGlass(env);
  }

  private own<T extends { dispose: () => void }>(item: T): T {
    this.owned.push(item);
    return item;
  }

  /** Lo de dentro no sale en el reflejo del suelo ni atiende al puntero. */
  private mesh(geometry: BufferGeometry, material: Material, isInner = true) {
    const mesh = new Mesh(geometry, material);
    if (isInner) mesh.layers.set(INNER_LAYER);
    return mesh;
  }

  private add(parent: Object3D, paint: (m: Model) => void, material: Material, isInner = true) {
    const mesh = this.mesh(this.own(build(paint)), material, isInner);
    parent.add(mesh);
    return mesh;
  }

  private plane([width, height]: [number, number], at: [number, number, number], material: Material, isInner = true) {
    const mesh = this.mesh(this.own(new PlaneGeometry(width, height)), material, isInner);
    mesh.position.set(...at);
    this.group.add(mesh);
    return mesh;
  }

  /** Cristales de la urna y metacrilato del murete: casi no se ven, salvo por lo que reflejan. */
  private buildGlass(env: MeshStandardMaterial['envMap']) {
    const pane = (color: string, opacity: number, shine: number) =>
      this.own(new MeshStandardMaterial({
        color, opacity, transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true, roughness: 0.04, metalness: 0, envMap: env, envMapIntensity: shine, blending: AdditiveBlending,
      }));
    const glass = pane('#0a0a14', 0.4, 0.5);
    const acrylic = pane('#2fd6e0', 0.16, 0.8);
    const walls: [Material, [number, number], [number, number, number], number][] = [
      [glass, [60, BOX.height], [0, BOX.height / 2, 30.4], 0],
      [glass, [57, BOX.height], [-32, BOX.height / 2, 0], -Math.PI / 2],
      [glass, [57, BOX.height], [32, BOX.height / 2, 0], Math.PI / 2],
      [acrylic, [BOX.x + CHUTE.right, CHUTE.wall], [(CHUTE.right - BOX.x) / 2, CHUTE.wall / 2, CHUTE.back - 0.5], 0],
      [acrylic, [BOX.z - CHUTE.back, CHUTE.wall], [CHUTE.right + 0.5, CHUTE.wall / 2, (BOX.z + CHUTE.back) / 2], Math.PI / 2],
      [acrylic, [TRAY.x[1] - TRAY.x[0], 11], [(TRAY.x[0] + TRAY.x[1]) / 2, TRAY.y[1] - 5.5, FRONT - 0.4], 0],
    ];
    for (const [material, size, at, yaw] of walls) {
      const mesh = this.plane(size, at, material);
      mesh.rotation.y = yaw;
      mesh.renderOrder = material === glass ? 5 : 4;
    }
  }

  /** Cambia un tipo de peluche por su versión detallada. Uno por fotograma: cada uno cuesta un rato. */
  refine() {
    const id = this.pending.pop();
    if (!id) return;
    const herd = this.plushes.get(id)!;
    herd.geometry.dispose();
    herd.geometry = sculptPlush(id);
  }

  update(game: Claw, delta: number, glow: number) {
    const { pincer, trolley, swing, phase, time } = game;
    this.light.toBox.value.copy(this.group.matrixWorld).invert();
    this.light.claw.value.set(pincer.x, pincer.y - 6, pincer.z);

    this.bridge.position.z = trolley.z;
    this.trolley.position.x = trolley.x;
    this.pincer.position.set(pincer.x, pincer.y, pincer.z);
    const drop = RAIL - pincer.y;
    this.pincer.rotation.set(-swing.z / drop, 0, swing.x / drop);
    this.fingers.forEach((finger, i) => (finger.rotation.z = pincer.angles[i]!));
    this.at.set(0, 9, 0).applyEuler(this.pincer.rotation);
    this.cable.position.copy(this.pincer.position).add(this.at);
    this.at.set(trolley.x, RAIL - 2, trolley.z).sub(this.cable.position);
    const length = this.at.length();
    this.cable.scale.y = length;
    this.cable.quaternion.setFromUnitVectors(UP, this.at.divideScalar(length));

    const isAiming = phase === 'aim';
    this.stick.rotation.set(isAiming ? trolley.vz * 0.02 : 0, 0, isAiming ? -trolley.vx * 0.02 : 0);
    this.button.position.set(14, phase === 'fall' || phase === 'close' ? 7.4 : 8, 0);
    this.buttonLight.emissiveIntensity = isAiming ? 0.55 + 0.45 * Math.sin(time * 5) : 0.15;

    const isParty = game.messageTime > 0 && game.prizes.length > 0 && phase === 'release';
    const pace = reducedMotion() ? 0 : isParty ? 1.6 : 0.05;
    this.tubes.color.setHSL((0.52 + time * pace) % 1, 1, 0.6).multiplyScalar(1.25 + glow * 0.6);
    for (const sign of this.signs) sign.color.setScalar(0.82 + glow * 0.35);

    this.placePlushes(game, delta);
  }

  private placePlushes({ bodies, prizes }: Claw, delta: number) {
    for (const herd of this.plushes.values()) herd.count = 0;
    const put = (id: PlushId) => {
      const herd = this.plushes.get(id)!;
      herd.setMatrixAt(herd.count++, this.matrix.compose(this.at, this.turn, ONE));
    };
    const { value: near } = this.light.near;
    near.forEach((sphere, i) => {
      const body = bodies[i];
      if (body) sphere.set(...body.position, body.reach * 0.68);
      else sphere.setY(-999);
    });
    for (const { kind, position, turn } of bodies) {
      this.at.set(...position);
      this.turn.set(...turn);
      put(kind.id as PlushId);
    }
    if (this.falls.length > prizes.length) this.falls = [];
    prizes.forEach((id, i) => {
      const seconds = (this.falls[i] = (this.falls[i] ?? 0) + delta);
      const place = prizes.length - 1 - i;
      if (place >= TRAY_SIZE) return;
      this.at.set(-20 + place * 3, Math.max(-54, -14 - 490 * seconds * seconds), 21 - place * 9);
      this.turn.copy(FACING);
      put(id);
    });
    for (const herd of this.plushes.values()) herd.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    for (const item of this.owned) item.dispose();
  }
}
