import type { Reading } from '../glucose';

interface NightscoutEntry {
  sgv?: number;
  date?: number;
  dateString?: string;
}

/**
 * Read the last `count` entries from a Nightscout site.
 *
 * Nightscout must allow this origin (CORS) and, for protected sites, have an
 * access token in the query string. The token is read from the local settings
 * form and never leaves the browser except toward the URL the user entered.
 */
export async function fetchNightscoutEntries(
  baseUrl: string,
  token: string,
  count = 60,
): Promise<Reading[]> {
  const base = baseUrl.trim().replace(/\/+$/, '');
  if (!base) throw new Error('Add a Nightscout URL first.');

  const url = new URL(`${base}/api/v1/entries.json`);
  url.searchParams.set('count', String(count));
  if (token.trim()) url.searchParams.set('token', token.trim());

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      mode: 'cors',
      cache: 'no-store',
    });
  } catch {
    throw new Error(
      'Could not reach Nightscout. Check the URL, HTTPS, and that the site sends CORS headers for this origin.',
    );
  }

  if (!response.ok) {
    throw new Error(
      response.status === 401 || response.status === 403
        ? 'Nightscout rejected the request. Check the access token in the site settings.'
        : `Nightscout answered ${response.status}.`,
    );
  }

  const payload: unknown = await response.json();
  if (!Array.isArray(payload)) throw new Error('Nightscout returned an unexpected payload.');

  const readings = (payload as NightscoutEntry[])
    .filter((entry) => typeof entry.sgv === 'number' && typeof entry.date === 'number')
    .map((entry) => ({ t: entry.date as number, g: entry.sgv as number }))
    .sort((a, b) => a.t - b.t);

  if (readings.length === 0) throw new Error('Nightscout has no readable entries yet.');

  const latest = readings[readings.length - 1].t;
  return readings.filter((reading) => reading.t >= latest - 3 * 60 * 60_000);
}
