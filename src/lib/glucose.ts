export type Unit = 'mg/dL' | 'mmol/L';

export const MMOL_FACTOR = 18.0182;

export interface Reading {
  /** Epoch milliseconds. */
  t: number;
  /** mg/dL. */
  g: number;
}

export function toDisplay(value: number, unit: Unit): number {
  return unit === 'mmol/L' ? value / MMOL_FACTOR : value;
}

export function fromDisplay(value: number, unit: Unit): number {
  return unit === 'mmol/L' ? value * MMOL_FACTOR : value;
}

export function formatGlucose(value: number, unit: Unit): string {
  return unit === 'mmol/L' ? (value / MMOL_FACTOR).toFixed(1) : Math.round(value).toString();
}

export function formatRange(low: number, high: number, unit: Unit): string {
  return `${formatGlucose(low, unit)}–${formatGlucose(high, unit)} ${unit}`;
}

/** Least-squares slope in mg/dL per minute over the recent window. */
export function estimateVelocity(readings: Reading[], windowMinutes = 20): number {
  if (readings.length < 2) return 0;
  const latest = readings[readings.length - 1].t;
  const cutoff = latest - windowMinutes * 60_000;
  const window = readings.filter((r) => r.t >= cutoff).slice(-14);
  if (window.length < 2) return 0;

  const origin = window[0].t;
  const xs = window.map((r) => (r.t - origin) / 60_000);
  const ys = window.map((r) => r.g);
  const n = xs.length;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i += 1) {
    num += (xs[i] - meanX) * (ys[i] - meanY);
    den += (xs[i] - meanX) ** 2;
  }
  if (den === 0) return 0;
  return Math.max(-7, Math.min(7, num / den));
}

export interface Trend {
  label: string;
  arrow: string;
  tone: 'up' | 'down' | 'flat';
}

export function trendFor(velocity: number): Trend {
  if (velocity > 2.5) return { label: 'Rising fast', arrow: '↑↑', tone: 'up' };
  if (velocity > 1.0) return { label: 'Rising', arrow: '↑', tone: 'up' };
  if (velocity > 0.3) return { label: 'Drifting up', arrow: '↗', tone: 'up' };
  if (velocity < -2.5) return { label: 'Falling fast', arrow: '↓↓', tone: 'down' };
  if (velocity < -1.0) return { label: 'Falling', arrow: '↓', tone: 'down' };
  if (velocity < -0.3) return { label: 'Drifting down', arrow: '↘', tone: 'down' };
  return { label: 'Steady', arrow: '→', tone: 'flat' };
}

export function formatVelocity(velocity: number, unit: Unit): string {
  const value = unit === 'mmol/L' ? velocity / MMOL_FACTOR : velocity;
  const digits = unit === 'mmol/L' ? 2 : 1;
  const epsilon = unit === 'mmol/L' ? 0.005 : 0.05;
  const normalized = Math.abs(value) < epsilon ? 0 : value;
  const sign = normalized > 0 ? '+' : '';
  return `${sign}${normalized.toFixed(digits)} ${unit}/min`;
}

export function timeInRange(readings: Reading[], low: number, high: number, windowMinutes = 180): number {
  if (readings.length === 0) return 0;
  const latest = readings[readings.length - 1].t;
  const window = readings.filter((r) => r.t >= latest - windowMinutes * 60_000);
  if (window.length === 0) return 0;
  const inside = window.filter((r) => r.g >= low && r.g <= high).length;
  return (inside / window.length) * 100;
}

export function relativeTime(t: number, now = Date.now()): string {
  const diff = Math.max(0, now - t);
  const minutes = Math.round(diff / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes === 1) return '1 min ago';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h ago` : `${hours} h ${rest} min ago`;
}

export function clockLabel(t: number): string {
  return new Date(t).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}
