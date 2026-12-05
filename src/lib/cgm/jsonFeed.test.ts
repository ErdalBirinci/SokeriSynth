import { describe, expect, test } from 'bun:test';
import { normaliseEntries } from './jsonFeed';

describe('normaliseEntries', () => {
  test('reads the documented { t, g } shape', () => {
    expect(normaliseEntries([{ t: 1_700_000_000_000, g: 118 }])).toEqual([
      { t: 1_700_000_000_000, g: 118 },
    ]);
  });

  test('reads Nightscout entries and treats date as seconds', () => {
    expect(normaliseEntries([{ sgv: 102, date: 1_700_000_000 }])).toEqual([
      { t: 1_700_000_000_000, g: 102 },
    ]);
  });

  test('unwraps container objects', () => {
    const readings = normaliseEntries({ readings: [{ t: 1_700_000_000_000, g: 99 }] });
    expect(readings).toHaveLength(1);
    expect(readings[0].g).toBe(99);
  });

  test('reads ISO timestamps and numeric strings', () => {
    const iso = '2026-01-01T12:00:00.000Z';
    expect(normaliseEntries([{ value: '145', timestamp: iso }])).toEqual([
      { t: Date.parse(iso), g: 145 },
    ]);
  });

  test('converts mmol/L readings under either key', () => {
    const [reading] = normaliseEntries([{ mmol: 6.5, t: 1_700_000_000_000 }]);
    expect(reading.g).toBeCloseTo(117.1, 1);
  });

  test('skips unusable rows, implausible values and sorts by time', () => {
    const readings = normaliseEntries([
      { t: 1_700_000_120_000, g: 130 },
      { g: 100 },
      { t: 1_700_000_060_000, g: 'not a number' },
      { t: 1_700_000_000_000, g: 110 },
      { t: 1_700_000_060_000, g: 900 },
    ]);
    expect(readings.map((reading) => reading.g)).toEqual([110, 130]);
  });
});
