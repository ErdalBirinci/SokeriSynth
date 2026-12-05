/**
 * Offline shell registration.
 *
 * The worker caches the app shell and every same-origin asset it serves, so a
 * second visit works without a network. Readings are never cached: they only
 * ever live in memory. Native builds load from a local origin and do not need
 * the worker at all.
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD) return;
  if (!('serviceWorker' in navigator)) return;

  const cap = (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (cap?.isNativePlatform?.()) return;

  window.addEventListener('load', () => {
    void navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .catch(() => {
        // Offline support is a bonus. A blocked worker must not disturb the monitor.
      });
  });
}
