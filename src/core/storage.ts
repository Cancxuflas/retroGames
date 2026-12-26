/**
 * Pasa a `extra-life` lo que se guardó con el primer nombre de la sala: récords y visitas.
 * Se hace aquí, al cargar el módulo, para que ocurra antes de que nadie lea sus datos.
 */
export function moveOldData() {
  const [before, after] = ['sala-neon', 'extra-life'];
  try {
    const records = localStorage.getItem(before);
    if (records !== null && localStorage.getItem(after) === null) {
      localStorage.setItem(after, records);
      localStorage.removeItem(before);
    }
    const progress = localStorage.getItem('centro-logros');
    if (progress?.includes(`"${before}"`)) {
      localStorage.setItem('centro-logros', progress.replace(`"${before}"`, `"${after}"`));
    }
  } catch {
    // Sin almacenamiento no hay nada que trasladar.
  }
}
moveOldData();

/** El almacenamiento puede estar bloqueado (modo privado, iframes): nunca debe romper la web. */
export function readSaved(key: string): Record<string, unknown> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '{}');
    return typeof saved === 'object' && saved !== null ? (saved as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function writeSaved(key: string, value: Record<string, unknown>) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Sin almacenamiento, los datos duran lo que dure la visita.
  }
}
