/**
 * Keep the screen awake while the monitor is sounding, so a phone left on a
 * desk does not sleep in the middle of a session. Best-effort only.
 */
export async function requestWakeLock(): Promise<WakeLockSentinel | null> {
  try {
    if ('wakeLock' in navigator && typeof navigator.wakeLock.request === 'function') {
      return await navigator.wakeLock.request('screen');
    }
  } catch {
    // Unsupported, insecure context, or denied by the browser.
  }
  return null;
}

export async function releaseWakeLock(sentinel: WakeLockSentinel | null): Promise<void> {
  try {
    await sentinel?.release();
  } catch {
    // Already released.
  }
}
