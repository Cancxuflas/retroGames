const KEY = 'centro-recarga';
/** Si vuelve a fallar tan pronto, no era una versión nueva: recargar otra vez no serviría. */
const RETRY_MS = 60_000;

/**
 * Al publicar se borran los archivos de la versión anterior. Quien tenía la web abierta los
 * pide al entrar en una zona y ya no están: se recarga una vez para pasar a la nueva.
 */
export function reloadOnUpdate() {
  window.addEventListener('vite:preloadError', () => {
    if (!navigator.onLine) return;
    try {
      if (Date.now() - Number(sessionStorage.getItem(KEY)) < RETRY_MS) return;
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch {
      // Sin forma de recordarlo podría recargarse sin fin: queda el botón «Recargar».
      return;
    }
    location.reload();
  });
}
