import { describe, expect, test } from 'bun:test';
import {
  estimateVelocity,
  formatGlucose,
  fromDisplay,
  timeInRange,
  toDisplay,
  trendFor,
} from './glucose';

const base = Date.UTC(2026, 0, 1, 12, 0, 0);

describe('estimateVelocity', () => {
  test('measures a clean rise in mg/dL per minute', () => {
    const readings = [100, 110, 120, 130, 140].map((g, index) => ({
      t: base + index * 5 * 60_000,
      g,
    }));
    expect(estimateVelocity(readings)).toBeCloseTo(2, 6);
  });

  test('returns zero for a flat line or a single reading', () => {
    expect(estimateVelocity([{ t: base, g: 120 }])).toBe(0);
    expect(
      estimateVelocity([
        { t: base, g: 120 },
        { t: base + 5 * 60_000, g: 120 },
      ]),
    ).toBe(0);
  });

  test('clamps extreme slopes', () => {
    expect(
      estimateVelocity([
        { t: base, g: 100 },
        { t: base + 5 * 60_000, g: 300 },
      ]),
    ).toBe(7);
  });
});

describe('units', () => {
  test('converts in both directions', () => {
    expect(toDisplay(180.182, 'mmol/L')).toBeCloseTo(10, 3);
    expect(fromDisplay(10, 'mmol/L')).toBeCloseTo(180.182, 3);
    expect(toDisplay(140, 'mg/dL')).toBe(140);
  });

  test('formats whole mg/dL and one-decimal mmol/L', () => {
    expect(formatGlucose(180.182, 'mg/dL')).toBe('180');
    expect(formatGlucose(180.182, 'mmol/L')).toBe('10.0');
  });
});

describe('timeInRange', () => {
  test('counts the share of readings inside the band', () => {
    const readings = [80, 120, 200, 100].map((g, index) => ({
      t: base + index * 5 * 60_000,
      g,
    }));
    expect(timeInRange(readings, 70, 180)).toBe(75);
  });
});

describe('trendFor', () => {
  test('labels direction and speed', () => {
    expect(trendFor(3).label).toBe('Rising fast');
    expect(trendFor(0).label).toBe('Steady');
    expect(trendFor(-1.5).label).toBe('Falling');
    expect(trendFor(-0.5).tone).toBe('down');
  });
});
