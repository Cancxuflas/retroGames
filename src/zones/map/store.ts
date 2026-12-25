import { create } from 'zustand';
import { reducedMotion } from '../../core/motion';
import { useStage } from '../../core/stage';
import { enterZone } from '../../core/travel';
import { ZONES } from '../registry';

interface MapState {
  /** Zona señalada con el ratón o con el foco del teclado. */
  highlighted: string | null;
  /** Zona hacia la que viaja la cámara. */
  target: string | null;
  notice: string | null;
  /** Alto que ocupa la lista de zonas: la cámara encuadra el mapa por encima. */
  bottom: number;
}

export const useMap = create<MapState>()(() => ({
  highlighted: null,
  target: null,
  notice: null,
  bottom: 130,
}));

export const highlight = (highlighted: string | null) => useMap.setState({ highlighted });

export function selectZone(id: string) {
  const zone = ZONES.find((candidate) => candidate.id === id);
  if (!zone || useMap.getState().target) return;
  if (zone.status === 'soon') {
    useMap.setState({ notice: `${zone.title}: abrirá próximamente` });
    return;
  }
  // Si la descarga falla aquí, el aviso lo da la propia zona al montarse.
  zone.preload().catch(() => {});
  if (useStage.getState().status !== 'ready' || reducedMotion()) enterZone(id);
  else useMap.setState({ target: id, highlighted: null, notice: null });
}
