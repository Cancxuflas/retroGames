import { useEffect } from 'react';

/** Retira un aviso pasados unos segundos. */
export function useNotice(notice: string | null, clear: () => void) {
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(clear, 3500);
    return () => clearTimeout(timer);
  }, [notice, clear]);
}
