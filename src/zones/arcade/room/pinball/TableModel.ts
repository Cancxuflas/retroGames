import {
  AdditiveBlending,
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  type Material,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
  Vector3,
  type WebGLRenderer,
} from 'three';
import { HALO, litCell, paintLitLamps, paintPlayfield } from '../../../../games/pinball/art';
import type { Pinball } from '../../../../games/pinball/pinball';
import {
  APRONS,
  BALL_RADIUS,
  BUMPERS,
  CENTER_X,
  DROPS,
  FLIPPER,
  GATES,
  LAMPS,
  PLUNGER,
  type Point,
  POSTS,
  RAILS,
  SAUCER,
  SENSORS,
  SLINGS,
  SPINNER,
  STANDUPS,
  TABLE,
  WALLS,
} from '../../../../games/pinball/table';
import { ballMaterial } from './ballMaterial';
import { neonEnvironment } from './environment';
import {
  band,
  cylinder,
  flipperOutline,
  merge,
  plate,
  rampTrough,
  ribbon,
  ring,
  spring,
  wireRamp,
} from './geometry';
import { bumperCapTexture, cardTexture, rampTexture, shadowTexture } from './textures';

type Disposable = { dispose: () => void };

const { width: W, length: L } = TABLE;
const MAX_BALLS = 6;
const FIELD_LIGHT = 1.05;
/** Donde la rampa de plástico deja paso al alambre. */
const TROUGH_END = 6;

const texture = (canvas: HTMLCanvasElement, anisotropy: number) => {
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = anisotropy;
  return map;
};

/**
 * Mesa completa en 3D. Se construye una sola vez, en las mismas coordenadas que la
 * física, y en cada fotograma solo copia el estado de la partida.
 */
export class TableModel {
  readonly group = new Group();

  private readonly env: Texture;
  private readonly owned = new Set<Disposable>();
  private readonly field: MeshPhysicalMaterial;
  private readonly lamps: { material: MeshBasicMaterial; mesh: Mesh; level: number }[] = [];
  private readonly balls: { mesh: Mesh; shadow: Mesh; material: ReturnType<typeof ballMaterial> }[] = [];
  private readonly flippers: Mesh[] = [];
  private readonly drops: Mesh[] = [];
  private readonly bumpers: { ring: Mesh; cap: MeshStandardMaterial }[] = [];
  private readonly slings: MeshStandardMaterial[] = [];
  private readonly stands: MeshStandardMaterial[] = [];
  private readonly domes: MeshStandardMaterial[] = [];
  private readonly spinner: Mesh;
  private readonly plunger = new Group();
  private readonly spring: Mesh;
  private readonly eye = new Vector3();

  constructor(renderer: WebGLRenderer) {
    this.env = this.own(neonEnvironment(renderer)).texture;
    const anisotropy = renderer.capabilities.getMaxAnisotropy();
    const art = this.own(texture(paintPlayfield(), anisotropy));
    const lit = this.own(texture(paintLitLamps(), anisotropy));

    this.field = this.own(
      new MeshPhysicalMaterial({
        map: art,
        // La serigrafía se ilumina sobre todo a sí misma: la luz de la sala lavaría sus colores.
        color: '#303030',
        emissive: '#ffffff',
        emissiveMap: art,
        emissiveIntensity: FIELD_LIGHT,
        roughness: 0.42,
        clearcoat: 0.7,
        clearcoatRoughness: 0.06,
        envMap: this.env,
        envMapIntensity: 0.12,
      }),
    );
    this.add(new PlaneGeometry(W, L).translate(W / 2, L / 2, 0), this.field);
    this.buildLamps(lit);

    const steel = this.metal('#d6d9e6', 0.16);
    const chrome = this.metal('#ffffff', 0.07);
    const rubber = this.plastic('#efeaf7', { roughness: 0.75 });
    this.buildWalls(steel, rubber);
    this.buildBumpers(chrome);
    this.buildSlings(rubber, steel);
    this.buildTargets(steel);
    this.buildFlippers(steel);
    this.buildRamps(chrome);
    this.buildApron();
    this.buildFlashers(chrome);

    this.spinner = this.add(
      new BoxGeometry(SPINNER.width - 0.15, 0.05, 0.85),
      this.plastic('#ffd23f', { emissive: '#ffb000', emissiveIntensity: 0.5, metalness: 0.4 }),
    );
    this.spinner.position.set(SPINNER.x, SPINNER.y, 0.75);

    this.spring = this.add(spring(0.3, 9), steel);
    this.spring.position.set(PLUNGER.x, 0.2, 0.55);
    this.plunger.add(
      new Mesh(
        this.own(
          merge([
            new BoxGeometry(0.24, 6.2, 0.24).translate(0, -3.1, 0.55),
            new BoxGeometry(0.72, 0.28, 0.72).translate(0, -0.14, 0.55),
          ]),
        ),
        steel,
      ),
    );
    this.group.add(this.plunger);
    this.buildBalls(art);
    // El ratón apunta al mueble: probar cada pieza en cada movimiento sería trabajo perdido.
    this.group.traverse((part) => (part.raycast = () => {}));
  }

  private own<T extends Disposable>(item: T): T {
    this.owned.add(item);
    return item;
  }

  private add(geometry: BufferGeometry, material: Material): Mesh {
    const mesh = new Mesh(this.own(geometry), material);
    this.group.add(mesh);
    return mesh;
  }

  private metal(color: string, roughness: number) {
    return this.own(
      new MeshStandardMaterial({ color, roughness, metalness: 1, envMap: this.env, envMapIntensity: 1.1 }),
    );
  }

  private plastic(color: string, extra: object = {}) {
    return this.own(
      new MeshStandardMaterial({
        color,
        roughness: 0.32,
        envMap: this.env,
        envMapIntensity: 0.7,
        ...extra,
      }),
    );
  }

  private glowing(color: string, idle: number) {
    return this.plastic(color, { emissive: color, emissiveIntensity: idle });
  }

  private buildLamps(lit: Texture) {
    LAMPS.forEach((lamp, index) => {
      const r = lamp.size * HALO;
      const [x, y] = lamp.at;
      const geometry = new PlaneGeometry(r * 2, r * 2).translate(x, y, 0.02);
      const uv = geometry.getAttribute('uv');
      const cell = litCell(index);
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, cell.u + uv.getX(i) * cell.size, 1 - cell.v - (1 - uv.getY(i)) * cell.size);
      }
      const material = this.own(
        new MeshBasicMaterial({
          map: lit,
          color: new Color(1.7, 1.7, 1.7),
          transparent: true,
          opacity: 0,
          depthWrite: false,
          toneMapped: false,
        }),
      );
      this.lamps.push({ material, mesh: this.add(geometry, material), level: 0 });
    });
  }

  private buildWalls(steel: Material, rubber: Material) {
    const pick = (material: string) => WALLS.filter((wall) => wall.material === material);
    const wood = this.plastic('#241046', { roughness: 0.4, metalness: 0.3 });
    this.add(merge(pick('rail').map((w) => ribbon(w.points, w.radius, 0, 1.15))), wood);
    this.add(merge(pick('steel').map((w) => ribbon(w.points, w.radius * 0.7, 0, 0.95))), steel);
    this.add(merge(pick('rubber').map((w) => ribbon(w.points, w.radius, 0.2, 0.75))), rubber);

    // Tubo de neón que recorre el borde del campo
    const [outer, inner] = pick('rail');
    const neon = this.own(
      new MeshBasicMaterial({ color: new Color('#22e6ff').multiplyScalar(1.5), toneMapped: false }),
    );
    this.add(ribbon(outer!.points.slice(0, 52), 0.07, 1.15, 1.27), neon);
    const pink = this.own(
      new MeshBasicMaterial({ color: new Color('#ff3d9a').multiplyScalar(1.6), toneMapped: false }),
    );
    this.add(ribbon(inner!.points, 0.07, 1.15, 1.27), pink);

    // Placas que rellenan las esquinas del fondo y los salientes laterales
    const plastic = this.glowing('#3a1a86', 0.25);
    const curve = outer!.points.slice(3, 52);
    const middle = Math.floor(curve.length / 2);
    this.add(
      merge([
        plate([...curve.slice(0, middle + 1), [0, L]], 0.9, 1.1),
        plate([...curve.slice(middle), [W, L]], 0.9, 1.1),
        plate([[0.05, 14.8], [0.95, 17.4], [0.05, 20.2]], 0.9, 1.1),
        plate([[18.45, 14.8], [17.55, 17.4], [18.45, 20.2]], 0.9, 1.1),
      ]),
      plastic,
    );

    this.add(
      merge(POSTS.flatMap(({ at, radius }) => [cylinder(at, radius, 0.25, 0.75), cylinder(at, 0.1, 0, 1.1)])),
      rubber,
    );
    // Pulsadores de alambre de los carriles
    const wires = SENSORS.filter(({ id }) => /nova|lane/.test(id));
    this.add(
      merge(wires.map(({ at }) => new BoxGeometry(0.07, 0.95, 0.1).translate(at[0], at[1], 0.03))),
      steel,
    );
    const orange = this.glowing('#ff8a1f', 0.8);
    this.add(merge(GATES.map((gate) => ribbon(gate, 0.05, 0.5, 0.62))), orange);
    this.add(ring([SAUCER.x, SAUCER.y], 0.66, 0.06, 0.03), steel);
  }

  private buildBumpers(chrome: Material) {
    const skirt = this.plastic('#f4efff');
    for (const { at, radius, color } of BUMPERS) {
      this.add(
        merge([cylinder(at, radius, 0, 0.18, radius * 0.92), cylinder(at, radius * 0.66, 0.18, 1.4)]),
        skirt,
      );
      const metal = this.add(ring([0, 0], radius * 0.95, 0.09, 0), chrome);
      metal.position.set(at[0], at[1], 0.95);
      const map = this.own(texture(bumperCapTexture(color), 4));
      const cap = this.own(
        new MeshStandardMaterial({
          map,
          emissive: '#ffffff',
          emissiveMap: map,
          emissiveIntensity: 0.7,
          roughness: 0.2,
          envMap: this.env,
          envMapIntensity: 0.5,
        }),
      );
      this.add(cylinder(at, radius * 1.02, 1.4, 1.62, radius * 0.94, 40), cap);
      this.bumpers.push({ ring: metal, cap });
    }
  }

  private buildSlings(rubber: Material, steel: Material) {
    SLINGS.forEach((triangle, i) => {
      this.add(band(triangle, 0.2, 0.5), rubber);
      this.add(merge(triangle.map((at) => cylinder(at, 0.13, 0, 1.2))), steel);
      const cover = this.glowing(i ? '#1a8fd6' : '#d62a78', 0.45);
      this.add(plate(triangle, 0.95, 1.1), cover);
      this.slings.push(cover);
    });
  }

  private buildTargets(steel: Material) {
    const green = this.glowing('#3de08a', 0.55);
    for (const [a, b] of DROPS) {
      const mesh = this.add(new BoxGeometry(b[0] - a[0], 0.16, 1).translate(0, 0, 0.5), green);
      mesh.position.set((a[0] + b[0]) / 2, a[1] + 0.03, 0);
      this.drops.push(mesh);
    }
    for (const [a, b] of STANDUPS) {
      const violet = this.glowing('#b05cff', 0.6);
      const middle = (a[0] + b[0]) / 2;
      this.add(new BoxGeometry(b[0] - a[0], 0.18, 0.95).translate(middle, a[1], 0.55), violet);
      this.add(new BoxGeometry(0.2, 0.5, 0.3).translate(middle, a[1] + 0.3, 0.4), steel);
      this.stands.push(violet);
    }
  }

  private buildFlippers(steel: Material) {
    const rubber = this.glowing('#ff6a1f', 0.35);
    const top = this.plastic('#fff6e8', { emissive: '#fff6e8', emissiveIntensity: 0.25 });
    const { length, base, tip } = FLIPPER;
    const outer = this.own(plate(flipperOutline(length, base - 0.03, tip - 0.03), 0.2, 0.8, 0.03));
    const inner = this.own(
      merge([plate(flipperOutline(length, base - 0.12, tip - 0.11), 0.78, 0.94, 0.03)]),
    );
    const pin = this.own(cylinder([0, 0], 0.17, 0.9, 1.02));
    for (let i = 0; i < 2; i++) {
      const mesh = new Mesh(outer, rubber);
      mesh.add(new Mesh(inner, top), new Mesh(pin, steel));
      this.flippers.push(mesh);
      this.group.add(mesh);
    }
  }

  private buildRamps(chrome: Material) {
    const map = this.own(texture(rampTexture(), 4));
    const trough = this.own(
      new MeshStandardMaterial({
        map,
        emissive: '#ffffff',
        emissiveMap: map,
        emissiveIntensity: 0.5,
        transparent: true,
        opacity: 0.62,
        side: DoubleSide,
        roughness: 0.15,
        envMap: this.env,
        depthWrite: false,
      }),
    );
    for (const rail of RAILS) {
      this.add(rampTrough(rail, TROUGH_END), trough).renderOrder = 2;
      this.add(wireRamp(rail, TROUGH_END - 0.2), chrome);
    }
  }

  private buildApron() {
    const dark = this.plastic('#1b0d3d', { roughness: 0.35, metalness: 0.4 });
    this.add(merge(APRONS.map((apron) => plate(apron, 0, 1.05))), dark);
    [2.75, CENTER_X * 2 - 2.75].forEach((x, i) => {
      const map = this.own(texture(cardTexture(i), 4));
      const material = this.own(new MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.35 }));
      this.add(new PlaneGeometry(4, 1.9).translate(x, 2.5, 1.07), material);
    });
  }

  private buildFlashers(chrome: Material) {
    const spots: [Point, string][] = [
      [[1.7, 40.3], '#ff3b30'],
      [[W - 1.7, 40.3], '#2f7bff'],
      [[0.42, 17.45], '#ffb02e'],
      [[18.08, 17.45], '#ffb02e'],
    ];
    for (const [at, color] of spots) {
      const size = at[1] > 30 ? 0.62 : 0.26;
      const dome = this.glowing(color, 0.3);
      this.add(
        new SphereGeometry(size, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)
          .rotateX(Math.PI / 2)
          .translate(at[0], at[1], 1.12),
        dome,
      );
      this.add(ring(at, size, 0.05, 1.13), chrome);
      this.domes.push(dome);
    }
  }

  private buildBalls(art: Texture) {
    const sphere = this.own(new SphereGeometry(BALL_RADIUS, 40, 28));
    const blob = this.own(new PlaneGeometry(BALL_RADIUS * 3.6, BALL_RADIUS * 3.6));
    const soft = this.own(texture(shadowTexture(), 1));
    const shade = this.own(
      new MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, color: '#000000' }),
    );
    for (let i = 0; i < MAX_BALLS; i++) {
      const material = this.own(ballMaterial(art));
      const mesh = new Mesh(sphere, material);
      const shadow = new Mesh(blob, shade);
      shadow.renderOrder = 1;
      // La posición de la bola cambia cada fotograma: no compensa comprobar si está a la vista.
      mesh.frustumCulled = shadow.frustumCulled = false;
      this.group.add(mesh, shadow);
      this.balls.push({ mesh, shadow, material });
    }
  }

  /** `eye` es la cámara en coordenadas del mundo; `highlight`, de 0 a 1, si la señalan. */
  update(game: Pinball, delta: number, eye: Vector3, highlight: number) {
    const { physics } = game;
    this.group.worldToLocal(this.eye.copy(eye));

    this.field.emissiveIntensity = FIELD_LIGHT + highlight * 0.25 + game.flashers * 0.35;
    LAMPS.forEach((lamp, i) => {
      const view = this.lamps[i]!;
      // Las bombillas tardan un instante en encenderse y en apagarse.
      view.level = MathUtils.damp(view.level, game.lampLevel(lamp.id), 26, delta);
      view.material.opacity = view.level;
      view.mesh.visible = view.level > 0.01;
    });

    this.balls.forEach(({ mesh, shadow, material }, i) => {
      const ball = physics.balls[i];
      mesh.visible = shadow.visible = ball !== undefined;
      if (!ball) return;
      mesh.position.set(ball.x, ball.y, ball.z + BALL_RADIUS);
      material.uniforms.center!.value.copy(mesh.position);
      material.uniforms.eye!.value.copy(this.eye);
      material.uniforms.flash!.value = game.flashers;
      // Con altura, la sombra se separa de la bola y se agranda.
      shadow.position.set(ball.x + ball.z * 0.25, ball.y - 0.14 - ball.z * 0.2, 0.04);
      shadow.scale.setScalar(1 + Math.max(0, ball.z) * 0.2);
    });

    physics.flippers.forEach((flipper, i) => {
      const mesh = this.flippers[i]!;
      mesh.position.set(flipper.pivot[0], flipper.pivot[1], 0);
      mesh.rotation.z = flipper.side === 1 ? flipper.angle : Math.PI - flipper.angle;
    });
    this.drops.forEach((mesh, i) => {
      mesh.position.z = MathUtils.damp(mesh.position.z, physics.dropsDown[i] ? -1.05 : 0, 24, delta);
    });
    this.bumpers.forEach(({ ring: metal, cap }, i) => {
      const flash = game.bumperFlash[i]!;
      metal.position.z = 0.95 - flash * 0.5;
      cap.emissiveIntensity = 0.7 + flash * 1.9 + game.flashers * 0.8;
    });
    this.slings.forEach((cover, i) => (cover.emissiveIntensity = 0.45 + game.slingFlash[i]! * 2));
    this.stands.forEach((target, i) => (target.emissiveIntensity = 0.6 + game.standFlash[i]! * 2));
    const strobe = Math.sin(game.time * 34) > 0 ? 1 : 0.25;
    this.domes.forEach((dome) => (dome.emissiveIntensity = 0.3 + game.flashers * 3.2 * strobe));

    this.spinner.rotation.x = game.spinnerAngle;
    const head = PLUNGER.y - game.pull * PLUNGER.travel;
    this.plunger.position.set(PLUNGER.x, head, 0);
    this.spring.scale.y = head - 0.5;
  }

  dispose() {
    for (const item of this.owned) item.dispose();
  }
}

/** Cristal: apenas se ve, salvo por el reflejo de los tubos del techo. */
export const glassMaterial = (map: Texture) =>
  new MeshBasicMaterial({
    map,
    transparent: true,
    opacity: 0.05,
    blending: AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
