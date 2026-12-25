export interface Size {
  width: number;
  height: number;
}

export interface WindowState {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  minimized: boolean;
  maximized: boolean;
}

/** Ventanas en el orden en que se abrieron; `stack` dice cuáles tapan a cuáles. */
export interface Windows {
  readonly list: readonly WindowState[];
  readonly stack: readonly string[];
}

export const EMPTY: Windows = { list: [], stack: [] };
export const MIN_SIZE: Size = { width: 280, height: 200 };
/** En un escritorio pequeño no hay sitio para ventanas sueltas: cada una lo ocupa todo. */
export const isCompact = ({ width, height }: Size) => width < 640 || height < 380;
/** Parte de la barra de título que siempre queda a mano. */
const GRIP = { width: 110, height: 40 };

const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(Math.max(min, max), x));

/** Mantiene una ventana al alcance del ratón y, si puede, entera dentro del escritorio. */
function fit(window: WindowState, area: Size): WindowState {
  const width = clamp(window.width, MIN_SIZE.width, area.width);
  const height = clamp(window.height, MIN_SIZE.height, area.height);
  return {
    ...window,
    width,
    height,
    x: clamp(window.x, GRIP.width - width, area.width - GRIP.width),
    y: clamp(window.y, 0, area.height - GRIP.height),
  };
}

const update = (state: Windows, id: string, change: (window: WindowState) => WindowState): Windows => ({
  ...state,
  list: state.list.map((window) => (window.id === id ? change(window) : window)),
});

const raise = (stack: readonly string[], id: string) => [...stack.filter((other) => other !== id), id];

/** La ventana activa: la de encima entre las que se ven. */
export const activeId = ({ list, stack }: Windows): string | null =>
  stack.findLast((id) => list.some((window) => window.id === id && !window.minimized)) ?? null;

/** Trae una ventana al frente; si estaba minimizada, la recupera. */
export const focus = (state: Windows, id: string): Windows =>
  state.list.some((window) => window.id === id)
    ? { ...update(state, id, (window) => ({ ...window, minimized: false })), stack: raise(state.stack, id) }
    : state;

export function open(state: Windows, id: string, size: Size, area: Size): Windows {
  if (state.list.some((window) => window.id === id)) return focus(state, id);
  // Cada ventana nueva sale algo desplazada, para que no tape del todo a la anterior.
  const step = (state.list.length % 5) * 28;
  const width = Math.min(size.width, area.width);
  const height = Math.min(size.height, area.height);
  const window = fit(
    {
      id,
      width,
      height,
      x: Math.round(clamp((area.width - width) / 2 - 30 + step, 0, area.width - width)),
      y: Math.round(clamp((area.height - height) / 2 - 40 + step, 0, area.height - height)),
      minimized: false,
      maximized: false,
    },
    area,
  );
  return { list: [...state.list, window], stack: [...state.stack, id] };
}

export const close = ({ list, stack }: Windows, id: string): Windows => ({
  list: list.filter((window) => window.id !== id),
  stack: stack.filter((other) => other !== id),
});

export const minimize = (state: Windows, id: string): Windows =>
  update(state, id, (window) => ({ ...window, minimized: true }));

export const toggleMaximized = (state: Windows, id: string): Windows =>
  focus(update(state, id, (window) => ({ ...window, maximized: !window.maximized })), id);

export const move = (state: Windows, id: string, x: number, y: number, area: Size): Windows =>
  update(state, id, (window) => fit({ ...window, x, y }, area));

/** Bordes de los que se tira: -1 izquierda o arriba, 1 derecha o abajo, 0 ninguno. */
export interface Edge {
  x: -1 | 0 | 1;
  y: -1 | 0 | 1;
}

/** Estira desde un borde a partir de cómo estaba la ventana al empezar a tirar. */
export function resize(state: Windows, start: WindowState, edge: Edge, dx: number, dy: number, area: Size): Windows {
  const along = (position: number, length: number, side: number, delta: number, min: number, limit: number) => {
    if (side === 1) return [position, clamp(length + delta, min, limit - position)] as const;
    // Al tirar del borde inicial, el contrario no se mueve.
    if (side === -1) {
      const from = clamp(position + delta, 0, position + length - min);
      return [from, position + length - from] as const;
    }
    return [position, length] as const;
  };
  const [x, width] = along(start.x, start.width, edge.x, dx, MIN_SIZE.width, area.width);
  const [y, height] = along(start.y, start.height, edge.y, dy, MIN_SIZE.height, area.height);
  return update(state, start.id, (window) => ({ ...window, x, y, width, height }));
}

/** Mete todo dentro cuando cambia el tamaño del escritorio. */
export const refit = (state: Windows, area: Size): Windows => ({
  ...state,
  list: state.list.map((window) => {
    const { x, y, width, height, ...rest } = fit(window, area);
    return { ...rest, width, height, x: clamp(x, 0, area.width - width), y: clamp(y, 0, area.height - height) };
  }),
});
