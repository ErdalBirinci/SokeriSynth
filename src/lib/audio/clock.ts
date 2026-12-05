/**
 * Tick source for the look-ahead scheduler.
 *
 * Notes are always placed on the AudioContext clock; this class only decides
 * when the engine wakes up to look ahead. A hidden tab throttles window timers
 * to roughly once a minute, which starves a scheduler that wants to look 300 ms
 * ahead. A dedicated worker keeps a steadier cadence. It is still best effort:
 * browsers throttle workers too, and they may suspend audio outright.
 */

const WORKER_SOURCE = `
let timer = null;
self.onmessage = (event) => {
  const message = event.data || {};
  if (message.command === 'start') {
    if (timer !== null) clearInterval(timer);
    timer = setInterval(() => self.postMessage('tick'), message.interval);
  } else if (message.command === 'stop') {
    if (timer !== null) clearInterval(timer);
    timer = null;
  }
};
`;

export class TickClock {
  readonly interval: number;

  private worker: Worker | null = null;
  private timer: number | null = null;
  private listener: (() => void) | null = null;

  constructor(interval = 80) {
    this.interval = interval;
  }

  /** True when the clock is running on a worker instead of the main thread. */
  get inWorker(): boolean {
    return this.worker !== null;
  }

  start(listener: () => void): void {
    this.stop();
    this.listener = listener;
    const worker = this.createWorker();
    if (worker) {
      this.worker = worker;
      worker.postMessage({ command: 'start', interval: this.interval });
      return;
    }
    this.timer = window.setInterval(() => this.listener?.(), this.interval);
  }

  stop(): void {
    if (this.worker) {
      this.worker.postMessage({ command: 'stop' });
      this.worker.terminate();
      this.worker = null;
    }
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  dispose(): void {
    this.stop();
    this.listener = null;
  }

  private createWorker(): Worker | null {
    if (typeof Worker === 'undefined' || typeof Blob === 'undefined') return null;
    let url: string | null = null;
    try {
      url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: 'text/javascript' }));
      const worker = new Worker(url);
      worker.onmessage = () => this.listener?.();
      return worker;
    } catch {
      // An inline worker can be blocked by a strict Content Security Policy.
      return null;
    } finally {
      if (url) URL.revokeObjectURL(url);
    }
  }
}
