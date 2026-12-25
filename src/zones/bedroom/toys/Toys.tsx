import { Html } from '@react-three/drei';
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { type BufferGeometry, type Group, MathUtils, type Mesh, Raycaster, Vector2 } from 'three';
import { useDisposable } from '../../../core/useDisposable';
import { STEP } from '../../../engine/types';
import { type PlushId, plushById } from '../../../plushes/kinds';
import { plushMaterial } from '../../../plushes/material';
import { type Body, PlushPhysics } from '../../../plushes/physics';
import { sculptPlush } from '../../../plushes/sculpt';
import { type OwnedPlush, placePlushes, type Spot, usePlushes } from '../../../plushes/store';
import { BACK, LEFT } from '../layout';
import { SoftShadow } from '../SoftShadow';
import { useBedroom } from '../store';
import { aimAt, heightBelow, SCALE, SOLIDS, stepTowards, WALLS, within } from './space';
import { derekAt } from './whereabouts';

const DETAIL = 0.5;
/** Mirando hacia quien entra en la habitación. */
const FACING: Body['turn'] = [0, Math.sin(0.22), 0, Math.cos(0.22)];
const DEREK_RADIUS = 0.23 / SCALE;
const KEY_SPEED = 75;
const ARROWS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
};

type V = [number, number, number];
/** Los recién ganados caen sobre la cama. */
const arrival = (i: number): V => [(LEFT + 0.5 + (i % 3) * 0.36) / SCALE, 1.05 / SCALE + Math.floor(i / 6) * 26, (BACK + 0.85 + (Math.floor(i / 3) % 2) * 0.5) / SCALE];

/** Los peluches y su física. Lo que no se toca se queda dormido y no cuesta nada. */
class Shelf {
  readonly derek: V = [0, -999, 0];
  readonly physics = new PlushPhysics({ walls: WALLS, solids: SOLIDS, pusher: { at: this.derek, radius: DEREK_RADIUS } });
  readonly items: { plush: OwnedPlush; body: Body }[];
  readonly newcomers: number;
  private awake = false;
  private restless = 0;
  private quiet = 0;
  private pending = 0;

  constructor(plushes: readonly OwnedPlush[]) {
    let arrivals = 0;
    this.items = plushes.map((plush) => {
      const { spot, kind } = plush;
      const at = spot ? (spot.at.map((value) => value / SCALE) as V) : arrival(arrivals++);
      const body = this.physics.add(plushById(kind), at, spot ? [...spot.turn] : FACING);
      return { plush, body };
    });
    this.newcomers = arrivals;
    if (arrivals) this.wake();
  }

  wake() {
    this.awake = true;
    this.restless = this.quiet = 0;
  }

  hold(body: Body, at: V) {
    this.physics.held = { body, at, turn: FACING };
    this.wake();
  }
  release() {
    this.physics.held = null;
    this.wake();
  }

  update(delta: number) {
    const { derek, physics } = this;
    const moved = Math.hypot(derekAt.x / SCALE - derek[0], (derekAt.y + 0.2) / SCALE - derek[1], derekAt.z / SCALE - derek[2]) > 0.05;
    derek[0] = derekAt.x / SCALE;
    derek[1] = (derekAt.y + 0.2) / SCALE;
    derek[2] = derekAt.z / SCALE;
    if (moved && this.items.some(({ body: { position: p, reach } }) => Math.hypot(p[0] - derek[0], p[1] - derek[1], p[2] - derek[2]) < reach + DEREK_RADIUS)) this.wake();
    if (!this.awake) return;
    for (this.pending += Math.min(delta, 0.1); this.pending >= STEP; this.pending -= STEP) physics.update(STEP);
    if (physics.held) return;
    this.restless += delta;
    this.quiet = physics.isStill() ? this.quiet + delta : 0;
    // Alguno puede quedarse temblando entre dos muebles: a los pocos segundos también se duerme.
    if (this.quiet < 0.5 && this.restless < 8) return;
    this.awake = false;
    this.save();
  }

  save() {
    const spots = new Map<number, Spot>();
    for (const { plush, body } of this.items) {
      const [x, y, z] = body.position.map((value) => Math.round(value * SCALE * 1000) / 1000) as V;
      spots.set(plush.key, { at: [x, y, z], turn: [...body.turn] });
    }
    placePlushes(spots);
  }
}

/** Los peluches ganados en La Zarpa: se cogen arrastrando y caen donde se sueltan. */
export function Toys({ quiet }: { quiet: boolean }) {
  // Solo se ganan en la sala: mientras se está aquí, la lista no cambia.
  const shelf = useMemo(() => new Shelf(usePlushes.getState().plushes), []);
  if (!shelf.items.length) return null;
  return <ToyBox shelf={shelf} quiet={quiet} />;
}

function ToyBox({ shelf, quiet }: { shelf: Shelf; quiet: boolean }) {
  const { gl, camera } = useThree();
  const models = useDisposable(() => {
    const kinds = [...new Set(shelf.items.map(({ plush }) => plush.kind))];
    return Object.fromEntries(kinds.map((kind) => [kind, sculptPlush(kind, DETAIL)])) as Partial<Record<PlushId, BufferGeometry>>;
  }, [shelf]);
  const { cloth } = useDisposable(() => ({ cloth: plushMaterial() }), []);
  const highlighted = useBedroom((state) => state.highlighted);
  const groups = useRef<(Group | null)[]>([]);
  const shadows = useRef<(Mesh | null)[]>([]);
  const strengths = useMemo(() => shelf.items.map(() => ({ strength: { value: 0 } })), [shelf]);
  /** Puntero que arrastra, y dónde está en la ventana. */
  const drag = useRef<{ id: number; body: Body; at: Vector2 } | null>(null);
  /** Peluche cogido con el teclado, y teclas pulsadas. */
  const carry = useRef<{ body: Body; keys: Set<string> } | null>(null);
  const caster = useMemo(() => new Raycaster(), []);

  useEffect(() => {
    if (shelf.newcomers) {
      useBedroom.setState({ notice: shelf.newcomers === 1 ? 'Tu peluche nuevo ha caído en la cama. Arrástralo a su sitio.' : 'Tus peluches nuevos han caído en la cama. Arrástralos a su sitio.' });
    }
    const { style } = gl.domElement;
    const before = style.touchAction;
    // Sin esto, el navegador se queda con el arrastre del dedo.
    style.touchAction = 'none';

    const drop = () => {
      drag.current = carry.current = null;
      shelf.release();
      useBedroom.setState({ highlighted: null });
    };
    const point = (event: PointerEvent) => {
      if (drag.current?.id === event.pointerId) drag.current.at.set(event.clientX, event.clientY);
    };
    const lift = (event: PointerEvent) => {
      if (drag.current?.id === event.pointerId) drop();
    };

    let turn = 0;
    const movePlush = (byKeyboard: boolean) => {
      if (!byKeyboard) return useBedroom.setState({ notice: 'Arrastra un peluche para cambiarlo de sitio.' });
      const { plush, body } = shelf.items[turn++ % shelf.items.length]!;
      carry.current = { body, keys: new Set() };
      goal.current = [...body.position];
      shelf.hold(body, [...body.position]);
      useBedroom.setState({ highlighted: `peluche-${plush.key}`, notice: `Tienes a ${plushById(plush.kind).title}. Muévelo con las flechas y suéltalo con espacio.` });
    };
    const onKey = (event: KeyboardEvent) => {
      if (!carry.current) return;
      const isDown = event.type === 'keydown';
      if (event.code in ARROWS) {
        if (isDown) carry.current.keys.add(event.code);
        else carry.current.keys.delete(event.code);
      } else if (isDown && !event.repeat && ['Space', 'Enter', 'Escape'].includes(event.code)) drop();
      else return;
      event.preventDefault();
      event.stopPropagation();
    };
    const onLeave = () => (carry.current || drag.current) && drop();
    // Con el ratón, coger un peluche ya quita el foco de donde estuviera.
    const onFocusOut = () => carry.current && drop();

    useBedroom.setState({ movePlush });
    window.addEventListener('pointermove', point);
    window.addEventListener('pointerup', lift);
    window.addEventListener('pointercancel', lift);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKey, true);
    window.addEventListener('focusout', onFocusOut);
    window.addEventListener('blur', onLeave);
    return () => {
      window.removeEventListener('pointermove', point);
      window.removeEventListener('pointerup', lift);
      window.removeEventListener('pointercancel', lift);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKey, true);
      window.removeEventListener('focusout', onFocusOut);
      window.removeEventListener('blur', onLeave);
      style.touchAction = before;
      useBedroom.setState({ movePlush: null });
      shelf.save();
    };
  }, [shelf, gl]);

  /** Adónde va lo que se lleva con el teclado. */
  const goal = useRef<V>([0, 0, 0]);
  /** Lleva lo que esté cogido hacia donde se señala. */
  const guide = (delta: number) => {
    const { held } = shelf.physics;
    if (!held) return;
    const { reach } = held.body;
    if (drag.current) {
      const { left, top, width, height } = gl.domElement.getBoundingClientRect();
      const { x, y } = drag.current.at;
      caster.setFromCamera(new Vector2(((x - left) / width) * 2 - 1, 1 - ((y - top) / height) * 2), camera);
      const { origin, direction } = caster.ray;
      goal.current = aimAt(origin.toArray().map((value) => value / SCALE) as V, direction.toArray() as V, reach * 0.8);
    } else if (carry.current) {
      const [x, , z] = goal.current;
      const step = KEY_SPEED * delta;
      let next: V = [x, 0, z];
      for (const key of carry.current.keys) next = [next[0] + ARROWS[key]![0] * step, 0, next[2] + ARROWS[key]![1] * step];
      const [a, , b] = within(next, reach);
      // Las baldas quedan fuera: desde arriba no habría forma de ponerlo debajo de ellas.
      goal.current = [a, heightBelow(a, 1.2 / SCALE, b) + reach + 7, b];
    }
    held.at = stepTowards(held.body.position, goal.current, reach);
  };

  useFrame((_, delta) => {
    guide(Math.min(delta, 0.05));
    shelf.update(delta);
    shelf.items.forEach(({ body }, i) => {
      const [x, y, z] = body.position;
      const group = groups.current[i]!;
      group.position.set(x * SCALE, y * SCALE, z * SCALE);
      group.children[0]!.quaternion.set(...body.turn);
      const floor = heightBelow(x, y, z);
      shadows.current[i]!.position.set(x * SCALE, floor * SCALE + 0.004, z * SCALE);
      strengths[i]!.strength.value = 0.6 * MathUtils.clamp(1.5 - (y - floor) / 24, 0, 1);
    });
  });

  const highlight = (id: string | null) => !drag.current && !carry.current && useBedroom.setState({ highlighted: id });
  const grab = (event: ThreeEvent<PointerEvent>, body: Body) => {
    if (quiet || drag.current || event.nativeEvent.button !== 0) return;
    event.stopPropagation();
    drag.current = { id: event.nativeEvent.pointerId, body, at: new Vector2(event.nativeEvent.clientX, event.nativeEvent.clientY) };
    shelf.hold(body, [...body.position]);
  };
  return shelf.items.map(({ plush, body }, i) => {
    const id = `peluche-${plush.key}`;
    return (
      <group key={plush.key}>
        <group
          ref={(group) => void (groups.current[i] = group)}
          onPointerDown={(event) => grab(event, body)}
          onClick={(event) => event.stopPropagation()}
          onPointerOver={(event) => {
            event.stopPropagation();
            highlight(id);
          }}
          onPointerOut={() => highlight(null)}
        >
          <mesh geometry={models[plush.kind]} material={cloth} scale={SCALE} receiveShadow raycast={() => null} />
          {/* Más fácil de coger que la silueta, sobre todo con el dedo. */}
          <mesh visible={false}>
            <sphereGeometry args={[body.reach * SCALE * 0.85, 10, 8]} />
          </mesh>
          {highlighted === id && !quiet && (
            <Html position={[0, body.reach * SCALE + 0.16, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
              <div className="tag" aria-hidden="true">
                <strong>{plushById(plush.kind).title}</strong>
                Arrastrar
              </div>
            </Html>
          )}
        </group>
        <SoftShadow ref={(mesh) => void (shadows.current[i] = mesh)} uniforms={strengths[i]!} size={[0.42, 0.42]} />
      </group>
    );
  });
}
