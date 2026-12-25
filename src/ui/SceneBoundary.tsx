import { Component, type ReactNode } from 'react';

interface Props {
  onFail: () => void;
  children: ReactNode;
}

/** Si el navegador no puede crear la sala 3D, los juegos siguen disponibles desde el menú. */
export class SceneBoundary extends Component<Props, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: unknown) {
    console.error('No se ha podido crear la sala 3D', error);
    this.props.onFail();
  }

  override render() {
    return this.state.failed ? null : this.props.children;
  }
}
