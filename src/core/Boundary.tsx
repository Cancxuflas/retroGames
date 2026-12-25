import { Component, type ReactNode } from 'react';

interface Props {
  onFail?: () => void;
  /** Lo que se enseña en lugar de la parte que ha fallado. */
  fallback?: ReactNode;
  children: ReactNode;
}

/** Aísla los fallos: si no se puede crear la escena 3D, la interfaz sigue disponible. */
export class Boundary extends Component<Props, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: unknown) {
    console.error('Ha fallado una parte de la página', error);
    this.props.onFail?.();
  }

  override render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
  }
}
