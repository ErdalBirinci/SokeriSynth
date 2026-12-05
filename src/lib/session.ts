import { MMOL_FACTOR, type Reading } from './glucose';

/**
 * Summary statistics for the window the monitor is showing.
 *
 * Everything is count-based, the same way `timeInRange` works: readings arrive
 * at a fixed CGM cadence, so counting readings is a good proxy for time and it
 * stays honest when the source has gaps.
 */
export interface WindowStats {
  count: number;
  firstAt: number | null;
  lastAt: number | null;
  durationMinutes: number;
  average: number;
  sd: number;
  /** Coefficient of variation, in percent. */
  cv: number;
  min: number | null;
  max: number | null;
  belowPct: number;
  inPct: number;
  abovePct: number;
  /** Glucose Management Indicator, in percent. Null below 12 readings. */
  gmi: number | null;
}

const EMPTY: WindowStats = {
  count: 0,
  firstAt: null,
  lastAt: null,
  durationMinutes: 0,
  average: 0,
  sd: 0,
  cv: 0,
  min: null,
  max: null,
  belowPct: 0,
  inPct: 0,
  abovePct: 0,
  gmi: null,
};

export function summariseWindow(
  readings: Reading[],
  low: number,
  high: number,
  windowMinutes = 180,
): WindowStats {
  if (readings.length === 0) return EMPTY;

  const latest = readings[readings.length - 1].t;
  const window = readings.filter((reading) => reading.t >= latest - windowMinutes * 60_000);
  if (window.length === 0) return EMPTY;

  const values = window.map((reading) => reading.g);
  const count = values.length;
  const average = values.reduce((total, value) => total + value, 0) / count;
  const variance = values.reduce((total, value) => total + (value - average) ** 2, 0) / count;
  const sd = Math.sqrt(variance);

  const below = values.filter((value) => value < low).length;
  const above = values.filter((value) => value > high).length;
  const inRange = count - below - above;

  const first = window[0].t;
  const last = window[window.length - 1].t;

  return {
    count,
    firstAt: first,
    lastAt: last,
    durationMinutes: Math.round((last - first) / 60_000),
    average,
    sd,
    cv: average > 0 ? (sd / average) * 100 : 0,
    min: Math.min(...values),
    max: Math.max(...values),
    belowPct: (below / count) * 100,
    inPct: (inRange / count) * 100,
    abovePct: (above / count) * 100,
    gmi: count >= 12 ? 3.31 + 0.02392 * average : null,
  };
}

/** A spreadsheet-friendly export. Both unit systems are included, unrounded. */
export function toCsv(readings: Reading[]): string {
  const rows = ['timestamp,iso,glucose_mg_dl,glucose_mmol_l'];
  for (const reading of readings) {
    rows.push(
      `${reading.t},${new Date(reading.t).toISOString()},${reading.g.toFixed(
        1,
      )},${(reading.g / MMOL_FACTOR).toFixed(2)}`,
    );
  }
  return `${rows.join('\n')}\n`;
}
