import type { Reading } from '../glucose';

/**
 * A deliberately tolerant JSON feed adapter.
 *
 * Bridges, home servers and scripts all expose glucose a little differently,
 * so this normalises the common shapes into `{ t, g }`:
 *
 * - `[{ "t": 1730000000000, "g": 118 }]`
 * - Nightscout entries: `[{ "sgv": 118, "date": 1730000000000 }]`
 * - any of the above wrapped in `{ "readings": [...] }`, `{ "entries": [...] }`,
 *   `{ "data": [...] }`, `{ "results": [...] }` or `{ "items": [...] }`
 * - glucose under `sgv`, `g`, `mgdl`, `glucose`, `value` or `mmol`
 * - time under `t`, `date`, `timestamp`, `time`, `dateString`, `created_at`,
 *   or an ISO timestamp
 */

const MGDL_PER_MMOL = 18.0182;

const GLUCOSE_KEYS = ['sgv', 'g', 'mgdl', 'mg/dL', 'glucose', 'GlucoseValue', 'value', 'Value'];
const MMOL_KEYS = ['mmol', 'mmol/L', 'mmolL'];
const TIME_KEYS = ['t', 'date', 'timestamp', 'time', 'dateString', 'created_at', 'Timestamp', 'DateTime'];
const CONTAINER_KEYS = ['readings', 'entries', 'data', 'results', 'items'];

type JsonRecord = Record<string, unknown>;

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function asTime(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    if (value > 1e12) return value;
    if (value > 1e9) return value * 1000;
    return null;
  }
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function pick(record: JsonRecord, keys: string[]): unknown {
  for (const key of keys) {
    if (key in record) return record[key];
  }
  return undefined;
}

function entriesOf(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === 'object') {
    for (const key of CONTAINER_KEYS) {
      const candidate = (payload as JsonRecord)[key];
      if (Array.isArray(candidate)) return candidate;
    }
  }
  return [];
}

/** Turn a decoded payload into sorted, de-duplicated readings. */
export function normaliseEntries(payload: unknown): Reading[] {
  const readings: Reading[] = [];

  for (const item of entriesOf(payload)) {
    if (!item || typeof item !== 'object') continue;
    const record = item as JsonRecord;

    let glucose = asNumber(pick(record, GLUCOSE_KEYS));
    if (glucose === null) {
      const mmol = asNumber(pick(record, MMOL_KEYS));
      if (mmol !== null) glucose = mmol * MGDL_PER_MMOL;
    }
    if (glucose === null) continue;

    // Some feeds report mmol/L under a generic key. Nothing physiological sits
    // between 0 and 30 mg/dL, so the small range is unambiguous.
    if (glucose > 0 && glucose < 30) glucose *= MGDL_PER_MMOL;

    const time = asTime(pick(record, TIME_KEYS));
    if (time === null) continue;
    if (glucose < 20 || glucose > 600) continue;

    readings.push({ t: time, g: Math.round(glucose * 10) / 10 });
  }

  readings.sort((a, b) => a.t - b.t);

  // Keep the last reading for a duplicate timestamp.
  const deduped: Reading[] = [];
  for (const reading of readings) {
    if (deduped.length > 0 && deduped[deduped.length - 1].t === reading.t) {
      deduped[deduped.length - 1] = reading;
    } else {
      deduped.push(reading);
    }
  }
  return deduped;
}

export async function fetchJsonEntries(url: string, count = 72): Promise<Reading[]> {
  const trimmed = url.trim();
  if (!trimmed) throw new Error('Add a JSON feed URL first.');

  let target: URL;
  try {
    target = new URL(trimmed);
  } catch {
    throw new Error('That feed URL is not a valid absolute URL.');
  }
  if (target.protocol !== 'http:' && target.protocol !== 'https:') {
    throw new Error('Feed URLs must use http or https.');
  }

  let response: Response;
  try {
    response = await fetch(target.toString(), {
      headers: { Accept: 'application/json' },
      mode: 'cors',
      cache: 'no-store',
    });
  } catch {
    throw new Error(
      'Could not reach the feed. Check the URL and that it sends CORS headers for this origin.',
    );
  }

  if (!response.ok) {
    throw new Error(
      response.status === 401 || response.status === 403
        ? `Feed rejected the request (${response.status}). Check the URL or its credentials.`
        : `Feed answered ${response.status}.`,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error('Feed did not return JSON.');
  }

  const readings = normaliseEntries(payload);
  if (readings.length === 0) {
    throw new Error(
      'Feed has no readable entries. Expected [{ t, g }] or Nightscout-style { sgv, date }.',
    );
  }

  const latest = readings[readings.length - 1].t;
  const recent = readings.filter((reading) => reading.t >= latest - 3 * 60 * 60_000);
  return recent.slice(-count);
}
