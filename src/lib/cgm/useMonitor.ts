import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { estimateVelocity, type Reading } from '../glucose';
import type { ScenarioId, Settings, SourceId } from '../settings';
import { DemoSource } from './demo';
import { fetchJsonEntries } from './jsonFeed';
import { fetchNightscoutEntries } from './nightscout';

export type MonitorStatus = 'idle' | 'connecting' | 'live' | 'error';

export interface MonitorEvent {
  kind: 'source' | 'error' | 'info' | 'audio';
  text: string;
}

const DEMO_TICK_MS = 2800;
const DEMO_MINUTES_PER_TICK = 3;
const MAX_READINGS = 160;

const SEED_START: Record<ScenarioId, number> = {
  steady: 112,
  'drift-down': 235,
  'drift-up': 68,
  rollercoaster: 145,
  hypo: 148,
  hyper: 138,
};

export const SOURCE_LABELS: Record<SourceId, string> = {
  demo: 'Built-in simulator',
  nightscout: 'Nightscout',
  json: 'JSON feed',
  manual: 'Manual readings',
};

export const SCENARIO_LABELS: Record<ScenarioId, string> = {
  steady: 'Steady',
  'drift-down': 'Slow fall',
  'drift-up': 'Slow rise',
  rollercoaster: 'Rollercoaster',
  hypo: 'Low',
  hyper: 'High',
};

function seedHistory(scenario: ScenarioId): Reading[] {
  const source = new DemoSource(scenario, SEED_START[scenario]);
  const spacing = 4 * 60_000;
  const end = Date.now();
  const points: Reading[] = [];
  for (let i = 44; i >= 0; i -= 1) {
    const g = source.step(4);
    points.push({ t: end - i * spacing, g: Math.round(g * 10) / 10 });
  }
  return points;
}

export interface MonitorApi {
  readings: Reading[];
  status: MonitorStatus;
  error: string | null;
  lastSync: number | null;
  glucose: number | null;
  velocity: number;
  addManual: (valueMgdl: number) => void;
  retry: () => void;
}

/**
 * Owns the CGM feed and turns it into a trend the sonifier can play.
 * Sources are interchangeable: a simulator, a Nightscout site, or manual entries.
 */
export function useMonitor(
  settings: Settings,
  onEvent?: (event: MonitorEvent) => void,
): MonitorApi {
  const [readings, setReadings] = useState<Reading[]>([]);
  const [status, setStatus] = useState<MonitorStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState<number | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const simClock = useRef(Date.now());

  const emit = useCallback(
    (event: MonitorEvent) => {
      onEvent?.(event);
    },
    [onEvent],
  );

  useEffect(() => {
    if (settings.source !== 'demo') return;
    const seeded = seedHistory(settings.scenario);
    simClock.current = seeded[seeded.length - 1]?.t ?? Date.now();
    setReadings(seeded);
    setStatus('live');
    setError(null);
    setLastSync(Date.now());

    const source = new DemoSource(settings.scenario, seeded[seeded.length - 1]?.g ?? 112);
    const timer = window.setInterval(() => {
      const g = source.step(DEMO_MINUTES_PER_TICK);
      simClock.current += DEMO_MINUTES_PER_TICK * 60_000;
      setReadings((previous) =>
        [...previous, { t: simClock.current, g: Math.round(g * 10) / 10 }].slice(-MAX_READINGS),
      );
      setLastSync(Date.now());
    }, DEMO_TICK_MS);

    return () => window.clearInterval(timer);
  }, [settings.source, settings.scenario]);

  useEffect(() => {
    if (settings.source === 'demo') return;
    // A fresh source starts without the previous source's readings on screen.
    setReadings([]);
    setStatus('idle');
    setError(null);
    setLastSync(null);
  }, [settings.source]);

  useEffect(() => {
    const remote = settings.source === 'nightscout' || settings.source === 'json';
    if (!remote) return;

    const target = settings.source === 'nightscout' ? settings.nightscoutUrl : settings.jsonUrl;
    if (!target.trim()) {
      setStatus('idle');
      setError(null);
      return;
    }

    const label = SOURCE_LABELS[settings.source];
    let cancelled = false;
    let timer: number | undefined;
    setStatus('connecting');
    setError(null);

    const load = async () => {
      try {
        const entries =
          settings.source === 'nightscout'
            ? await fetchNightscoutEntries(settings.nightscoutUrl, settings.nightscoutToken, 72)
            : await fetchJsonEntries(settings.jsonUrl, 72);
        if (cancelled) return;
        setReadings(entries.slice(-MAX_READINGS));
        setStatus('live');
        setError(null);
        setLastSync(Date.now());
        emit({ kind: 'source', text: `${label} connected.` });
      } catch (caught) {
        if (cancelled) return;
        const message = caught instanceof Error ? caught.message : `${label} request failed.`;
        setStatus('error');
        setError(message);
        emit({ kind: 'error', text: message });
      } finally {
        if (!cancelled) {
          timer = window.setTimeout(load, Math.max(15, settings.pollSeconds) * 1000);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [
    settings.source,
    settings.nightscoutUrl,
    settings.nightscoutToken,
    settings.jsonUrl,
    settings.pollSeconds,
    retryToken,
    emit,
  ]);

  useEffect(() => {
    const label = SOURCE_LABELS[settings.source];
    emit({ kind: 'source', text: `Source set to ${label}.` });
  }, [settings.source, emit]);

  const rawVelocity = useMemo(() => estimateVelocity(readings), [readings]);
  const [velocity, setVelocity] = useState(0);

  useEffect(() => {
    const alpha = Math.max(0.15, 1 - Math.min(0.85, settings.smoothing));
    setVelocity((previous) => previous + (rawVelocity - previous) * alpha);
  }, [rawVelocity, settings.smoothing]);

  const glucose = readings.length > 0 ? readings[readings.length - 1].g : null;

  const addManual = useCallback((valueMgdl: number) => {
    setReadings((previous) => [...previous, { t: Date.now(), g: valueMgdl }].slice(-MAX_READINGS));
    setStatus('live');
    setLastSync(Date.now());
  }, []);

  const retry = useCallback(() => setRetryToken((token) => token + 1), []);

  return {
    readings,
    status,
    error,
    lastSync,
    glucose,
    velocity,
    addManual,
    retry,
  };
}
