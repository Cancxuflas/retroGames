import { create } from 'zustand';

interface BedroomState {
  /** Luz del techo, la del interruptor de la pared. */
  ceiling: boolean;
  /** Lámpara de la mesilla. */
  lamp: boolean;
  /** Objeto señalado con el ratón o con el foco del teclado. */
  highlighted: string | null;
  notice: string | null;
  /** La cámara ya está delante del ordenador. */
  seated: boolean;
  /** Lo pone Derek mientras está en la habitación. */
  petDerek: (() => void) | null;
  /** Lo ponen los peluches si hay alguno: con el teclado coge el siguiente. */
  movePlush: ((byKeyboard: boolean) => void) | null;
}

export const useBedroom = create<BedroomState>()(() => ({
  ceiling: false,
  lamp: true,
  highlighted: null,
  notice: null,
  seated: false,
  petDerek: null,
  movePlush: null,
}));

export type Lights = Pick<BedroomState, 'ceiling' | 'lamp'>;
