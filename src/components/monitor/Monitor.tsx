import { useCallback, useEffect, useRef, useState } from 'react';
import { Sonifier } from '../../lib/audio/sonifier';
import type { MonitorEvent } from '../../lib/cgm/useMonitor';
import { SOURCE_LABELS, useMonitor } from '../../lib/cgm/useMonitor';
import type { Settings } from '../../lib/settings';
import { releaseWakeLock, requestWakeLock } from '../../lib/wakeLock';
import { ArrowLeft, Play, Stop, WaveMark } from '../Icons';
import ReaderPanel from './ReadingPanel';
import SessionLog, { type LogEntry } from './SessionLog';
import SessionSummary from './SessionSummary';
import SonifyPanel, { type RailPulse } from './SonifyPanel';
import SourcePanel from './SourcePanel';
import TargetsPanel from './TargetsPanel';
import TrendChart from './TrendChart';

interface MonitorProps {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  onBack: () => void;
}

const STATUS_TEXT: Record<string, string> = {
  live: 'Live',
  connecting: 'Connecting',
  error: 'Connection error',
  idle: 'Waiting',
};

// The top bar must fit a phone, so the chip uses a short label there.
const SHORT_SOURCE: Record<string, string> = {
  demo: 'Simulator',
  nightscout: 'Nightscout',
  json: 'JSON',
  manual: 'Manual',
};

export default function Monitor({ settings, update, onBack }: MonitorProps) {
  const [listening, setListening] = useState(false);
  const [pulses, setPulses] = useState<RailPulse[]>([]);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [now, setNow] = useState(() => Date.now());

  const sonifier = useRef<Sonifier | null>(null);
  const wakeLock = useRef<WakeLockSentinel | null>(null);
  const logId = useRef(0);
  const pulseId = useRef(0);

  const supported =
    typeof window !== 'undefined' &&
    Boolean(window.AudioContext ?? (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext);

  const pushLog = useCallback((event: MonitorEvent) => {
    logId.current += 1;
    const entry: LogEntry = {
      id: logId.current,
      at: Date.now(),
      kind: event.kind,
      text: event.text,
    };
    setLog((previous) => {
      const head = previous[0];
      if (head && head.text === entry.text && entry.at - head.at < 1500) return previous;
      return [entry, ...previous].slice(0, 30);
    });
  }, []);

  const {
    readings,
    status,
    error,
    lastSync,
    glucose,
    velocity,
    addManual,
    retry,
  } = useMonitor(settings, pushLog);

  useEffect(() => {
    const engine = new Sonifier();
    engine.onPulse = (info) => {
      pulseId.current += 1;
      const pulse: RailPulse = {
        id: pulseId.current,
        semitone: info.semitone,
        urgency: info.urgency,
      };
      setPulses((previous) => [...previous, pulse].slice(-24));
    };
    sonifier.current = engine;
    return () => {
      if (sonifier.current === engine) sonifier.current = null;
      void engine.dispose();
    };
  }, []);

  useEffect(() => {
    sonifier.current?.update({
      glucose: glucose ?? (settings.low + settings.high) / 2,
      velocity,
      low: settings.low,
      high: settings.high,
      volume: settings.volume,
      voice: settings.voice,
      density: settings.density,
    });
  }, [
    glucose,
    velocity,
    settings.low,
    settings.high,
    settings.volume,
    settings.voice,
    settings.density,
  ]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 20_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden' && listening) {
        pushLog({
          kind: 'info',
          text: 'Tab hidden — the worker keeps ticking, but browsers may suspend the audio context until you return.',
        });
        return;
      }
      if (document.visibilityState === 'visible' && listening) {
        void sonifier.current?.resume();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [listening, pushLog]);

  const toggleAudio = useCallback(async () => {
    const engine = sonifier.current;
    if (!engine || !supported) return;

    if (listening) {
      setListening(false);
      await engine.stop();
      await releaseWakeLock(wakeLock.current);
      wakeLock.current = null;
      pushLog({ kind: 'audio', text: 'Sound stopped.' });
      return;
    }

    await engine.start();
    setPulses([]);
    setListening(true);
    wakeLock.current = await requestWakeLock();
    pushLog({
      kind: 'audio',
      text: wakeLock.current
        ? 'Sound started. Screen wake lock active.'
        : 'Sound started. Silence means steady and in range.',
    });
  }, [listening, pushLog, supported]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.repeat) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          'input, textarea, select, button, a, summary, [contenteditable="true"]',
        )
      ) {
        return;
      }
      event.preventDefault();
      void toggleAudio();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleAudio]);

  useEffect(() => {
    return () => {
      if (wakeLock.current) void releaseWakeLock(wakeLock.current);
    };
  }, []);

  const preview = useCallback(() => {
    void sonifier.current?.ping(7);
    pushLog({ kind: 'audio', text: 'Previewed a tonic dyad.' });
  }, [pushLog]);

  const statusText =
    status === 'live' ? `Live · ${SOURCE_LABELS[settings.source]}` : STATUS_TEXT[status];

  return (
    <div className="monitor">
      <header className="mon-top">
        <div className="shell mon-top-inner">
          <div className="mon-brand">
            <button
              type="button"
              className="mon-back"
              onClick={onBack}
              aria-label="Back to the overview page"
            >
              <ArrowLeft size={15} />
              Overview
            </button>
            <span style={{ width: 1, height: 22, background: 'var(--line)' }} aria-hidden />
            <a
              className="brand brand--sm"
              href="#/"
              onClick={(event) => {
                event.preventDefault();
                onBack();
              }}
            >
              <span className="brand-mark" style={{ width: 32, height: 32, borderRadius: 9 }}>
                <WaveMark size={18} />
              </span>
              <span className="brand-name" style={{ fontSize: 21 }}>
                Sokeri<em>Synth</em>
              </span>
            </a>
          </div>

          <div className="mon-top-right">
            <button
              type="button"
              className="source-chip"
              aria-label={`Data source: ${SOURCE_LABELS[settings.source]}. Change the source.`}
              onClick={() => {
                document
                  .getElementById('data-source')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                document.getElementById('data-source')?.focus({ preventScroll: true })
              }}
            >
              <i aria-hidden />
              <span className="source-chip-full">{SOURCE_LABELS[settings.source]}</span>
              <span className="source-chip-short">
                {SHORT_SOURCE[settings.source] ?? SOURCE_LABELS[settings.source]}
              </span>
            </button>
            <span className="status-pill" data-status={status}>
              <i />
              {statusText}
            </span>
            <button
              type="button"
              className={`btn btn-sm ${listening ? 'btn-ghost' : 'btn-primary'}`}
              onClick={() => void toggleAudio()}
              disabled={!supported || glucose === null}
            >
              {listening ? <Stop size={13} /> : <Play size={13} />}
              {listening ? 'Stop sound' : 'Start sound'}
            </button>
          </div>
        </div>
      </header>

      <main className="shell mon-main">
        <div className="mon-intro">
          <div>
            <h1>
              Live <em>monitor</em>
            </h1>
            <p>
              Read, smooth, sonify. The audio follows the trend you see here; nothing leaves this
              browser.
            </p>
          </div>
          <span className="mon-kbd">
            <kbd>Space</kbd> toggles the sound
          </span>
        </div>

        <div className="mon-grid">
          <div className="mon-left">
            <ReaderPanel
              readings={readings}
              glucose={glucose}
              velocity={velocity}
              low={settings.low}
              high={settings.high}
              unit={settings.unit}
              sourceLabel={SOURCE_LABELS[settings.source]}
              now={now}
            />
            <TrendChart
              readings={readings}
              low={settings.low}
              high={settings.high}
              unit={settings.unit}
            />
            <SessionSummary
              readings={readings}
              low={settings.low}
              high={settings.high}
              unit={settings.unit}
            />
            <TargetsPanel settings={settings} update={update} />
          </div>

          <aside className="mon-right">
            <SonifyPanel
              settings={settings}
              update={update}
              glucose={glucose}
              velocity={velocity}
              listening={listening}
              supported={supported}
              pulses={pulses}
              onToggle={() => void toggleAudio()}
              onPreview={preview}
            />
            <SourcePanel
              settings={settings}
              update={update}
              status={status}
              error={error}
              lastSync={lastSync}
              onRetry={retry}
              addManual={addManual}
              now={now}
            />
            <SessionLog entries={log} />
          </aside>
        </div>

        <footer className="mon-foot">
          <span>
            <strong>Not a medical device.</strong> Keep your CGM alarms on and never make treatment
            decisions from a tone.
          </span>
          <span className="mono">
            SokeriSynth · local session ·{' '}
            <a href="https://erdalbirinci.github.io/SokeriLabs/">Sokeri Labs</a>
          </span>
        </footer>
      </main>
    </div>
  );
}
