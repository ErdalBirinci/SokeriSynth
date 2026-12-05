import { describe, expect, test } from 'bun:test';
import { summariseWindow, toCsv } from './session';

const base = Date.UTC(2026, 0, 1, 12, 0, 0);
const readings = [60, 100, 200, 120].map((g, index) => ({
  t: base + index * 5 * 60_000,
  g,
}));

describe('summariseWindow', () => {
  test('splits the window into below, in and above range', () => {
    const stats = summariseWindow(readings, 70, 180);
    expect(stats.count).toBe(4);
    expect(stats.belowPct).toBe(25);
    expect(stats.inPct).toBe(50);
    expect(stats.abovePct).toBe(25);
    expect(stats.belowPct + stats.inPct + stats.abovePct).toBe(100);
  });

  test('computes average, deviation and variation', () => {
    const stats = summariseWindow(readings, 70, 180);
    expect(stats.average).toBe(120);
    expect(stats.sd).toBeCloseTo(50.99, 2);
    expect(stats.cv).toBeCloseTo(42.49, 2);
    expect(stats.min).toBe(60);
    expect(stats.max).toBe(200);
    expect(stats.durationMinutes).toBe(15);
  });

  test('ignores readings older than the window', () => {
    const stale = { t: base - 5 * 60 * 60_000, g: 300 };
    const stats = summariseWindow([stale, ...readings], 70, 180);
    expect(stats.count).toBe(4);
    expect(stats.max).toBe(200);
  });

  test('reports a GMI estimate only once there are enough readings', () => {
    expect(summariseWindow(readings, 70, 180).gmi).toBeNull();
    const stable = Array.from({ length: 12 }, (_, index) => ({
      t: base + index * 5 * 60_000,
      g: 120,
    }));
    expect(summariseWindow(stable, 70, 180).gmi).toBeCloseTo(6.18, 2);
  });

  test('handles an empty window', () => {
    const stats = summariseWindow([], 70, 180);
    expect(stats.count).toBe(0);
    expect(stats.average).toBe(0);
    expect(stats.min).toBeNull();
    expect(stats.gmi).toBeNull();
  });
});

describe('toCsv', () => {
  test('writes both unit systems with a header', () => {
    const lines = toCsv([{ t: base, g: 180.182 }]).trim().split('\n');
    expect(lines[0]).toBe('timestamp,iso,glucose_mg_dl,glucose_mmol_l');
    expect(lines[1]).toContain('180.2,10.00');
    expect(lines[1]).toContain('2026-01-01T12:00:00.000Z');
  });
});
