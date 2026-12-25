import { create } from 'zustand';
import { unlock } from '../achievements/store';
import { readSaved, writeSaved } from '../core/storage';
import { type PlushId, PLUSHES } from './kinds';

export const PLUSHES_KEY = 'centro-peluches';
/** Con más, la habitación se quedaría pequeña: se va el más antiguo de los repetidos. */
export const MAX_PLUSHES = 12;

/** Dónde se dejó: centro en metros y giro como cuaternión. */
export interface Spot {
  at: readonly [number, number, number];
  turn: readonly [number, number, number, number];
}
export interface OwnedPlush {
  /** Distingue a dos iguales. */
  key: number;
  kind: PlushId;
  /** Los recién ganados aún no tienen sitio. */
  spot: Spot | null;
}

const numbers = (value: unknown, length: number) =>
  Array.isArray(value) && value.length === length && value.every(Number.isFinite);

export function loadPlushes(): OwnedPlush[] {
  const { plushes } = readSaved(PLUSHES_KEY);
  if (!Array.isArray(plushes)) return [];
  return (plushes as (Partial<OwnedPlush> | null)[])
    .filter((item) => PLUSHES.some(({ id }) => id === item?.kind))
    .slice(0, MAX_PLUSHES)
    .map((item, key) => {
      const spot = item!.spot;
      return { key, kind: item!.kind!, spot: spot && numbers(spot.at, 3) && numbers(spot.turn, 4) ? { at: spot.at, turn: spot.turn } : null };
    });
}

export const usePlushes = create<{ plushes: readonly OwnedPlush[] }>()(() => ({ plushes: loadPlushes() }));

function save(plushes: readonly OwnedPlush[]) {
  usePlushes.setState({ plushes });
  writeSaved(PLUSHES_KEY, { version: 1, plushes: plushes.map(({ kind, spot }) => ({ kind, spot })) });
}

/** Se lleva a casa un peluche de la máquina. */
export function winPlush(kind: PlushId) {
  let { plushes } = usePlushes.getState();
  if (plushes.length >= MAX_PLUSHES) {
    const spare = plushes.find((a) => plushes.some((b) => b !== a && b.kind === a.kind));
    plushes = plushes.filter((item) => item !== spare);
  }
  const key = 1 + Math.max(-1, ...plushes.map((item) => item.key));
  save([...plushes, { key, kind, spot: null }]);
  unlock('peluche');
  const { plushes: all } = usePlushes.getState();
  if (PLUSHES.every(({ id }) => all.some((item) => item.kind === id))) unlock('coleccion');
}

/** Apunta dónde han quedado, para la próxima visita. */
export function placePlushes(spots: ReadonlyMap<number, Spot>) {
  save(usePlushes.getState().plushes.map((item) => ({ ...item, spot: spots.get(item.key) ?? item.spot })));
}
