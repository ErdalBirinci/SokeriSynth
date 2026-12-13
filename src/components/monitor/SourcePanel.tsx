import { useEffect, useState } from 'react';
import { MMOL_FACTOR, fromDisplay } from '../../lib/glucose';
import type { MonitorStatus } from '../../lib/cgm/useMonitor';
import { SCENARIO_LABELS, SOURCE_LABELS } from '../../lib/cgm/useMonitor';
import type { ScenarioId, Settings, SourceId } from '../../lib/settings';
import { Check, Close, Link } from '../Icons';

interface SourcePanelProps {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  status: MonitorStatus;
  error: string | null;
  lastSync: number | null;
  onRetry: () => void;
  addManual: (valueMgdl: number) => void;
  now: number;
}

const SOURCES: { id: SourceId; label: string }[] = [
  { id: 'demo', label: 'Simulator' },
  { id: 'nightscout', label: 'Nightscout' },
  { id: 'json', label: 'JSON' },
  { id: 'manual', label: 'Manual' },
];

const SCENARIOS: ScenarioId[] = [
  'steady',
  'drift-down',
  'drift-up',
  'rollercoaster',
  'hypo',
  'hyper',
];

function syncLabel(value: number | null, now: number): string {
  if (!value) return 'No sync yet';
  const seconds = Math.max(0, Math.round((now - value) / 1000));
  if (seconds < 20) return 'Synced just now';
  if (seconds < 90) return `Synced ${seconds} s ago`;
  return `Synced ${Math.round(seconds / 60)} min ago`;
}

export default function SourcePanel({
  settings,
  update,
  status,
  error,
  lastSync,
  onRetry,
  addManual,
  now,
}: SourcePanelProps) {
  const [nsUrl, setNsUrl] = useState(settings.nightscoutUrl);
  const [nsToken, setNsToken] = useState(settings.nightscoutToken);
  const [feedUrl, setFeedUrl] = useState(settings.jsonUrl);
  const [manual, setManual] = useState('');

  useEffect(() => {
    setNsUrl(settings.nightscoutUrl);
    setNsToken(settings.nightscoutToken);
    setFeedUrl(settings.jsonUrl);
  }, [settings.nightscoutUrl, settings.nightscoutToken, settings.jsonUrl]);

  const isRemote = settings.source === 'nightscout' || settings.source === 'json';

  const connect = () => {
    if (settings.source === 'nightscout') {
      update({ nightscoutUrl: nsUrl.trim(), nightscoutToken: nsToken.trim() });
    } else {
      update({ jsonUrl: feedUrl.trim() });
    }
    onRetry();
  };

  const submitManual = () => {
    const parsed = Number(manual.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    addManual(fromDisplay(parsed, settings.unit));
    setManual('');
  };

  return (
    <section className="panel source-panel" id="data-source" tabIndex={-1} aria-label="Data source">
      <div className="panel-head">
        <span className="panel-title">
          <Link size={15} />
          Data source
        </span>
        <span className="panel-note">{SOURCE_LABELS[settings.source]}</span>
      </div>

      <div className="source-tabs" role="tablist" aria-label="Data source">
        {SOURCES.map((source) => (
          <button
            key={source.id}
            type="button"
            role="tab"
            aria-selected={settings.source === source.id}
            className={`source-tab${settings.source === source.id ? ' is-active' : ''}`}
            onClick={() => update({ source: source.id })}
          >
            {source.label}
          </button>
        ))}
      </div>

      <div className="source-body">
        {settings.source === 'demo' && (
          <>
            <div className="scenario-grid">
              {SCENARIOS.map((scenario) => (
                <button
                  key={scenario}
                  type="button"
                  className={`scenario${settings.scenario === scenario ? ' is-active' : ''}`}
                  onClick={() => update({ scenario })}
                >
                  {SCENARIO_LABELS[scenario]}
                </button>
              ))}
            </div>
            <p className="source-note">
              A simulated feed in accelerated time: each tick advances three minutes. Switch
              scenarios to hear how the same engine voices a fall, a rise, or a steady line.
            </p>
          </>
        )}

        {isRemote && (
          <>
            <div className="source-fields">
              {settings.source === 'nightscout' ? (
                <>
                  <div className="field">
                    <label htmlFor="ns-url">Nightscout URL</label>
                    <input
                      id="ns-url"
                      className="input input--mono"
                      type="url"
                      inputMode="url"
                      placeholder="https://your-site.nightscout.cloud"
                      value={nsUrl}
                      onChange={(event) => setNsUrl(event.target.value)}
                      autoComplete="off"
                      spellCheck={false}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="ns-token">Access token</label>
                    <input
                      id="ns-token"
                      className="input input--mono"
                      type="password"
                      placeholder="optional for public sites"
                      value={nsToken}
                      onChange={(event) => setNsToken(event.target.value)}
                      autoComplete="off"
                    />
                    <small>Stored in this browser only. Never sent anywhere else.</small>
                  </div>
                </>
              ) : (
                <div className="field">
                  <label htmlFor="feed-url">Feed URL</label>
                  <input
                    id="feed-url"
                    className="input input--mono"
                    type="url"
                    inputMode="url"
                    placeholder="https://example.com/glucose.json"
                    value={feedUrl}
                    onChange={(event) => setFeedUrl(event.target.value)}
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <small>
                    Returns <code>{'[{ "t": 1730000000000, "g": 118 }]'}</code>, Nightscout
                    entries, or any of those inside <code>readings</code>.
                  </small>
                </div>
              )}

              <div className="field">
                <label htmlFor="poll">Poll interval</label>
                <select
                  id="poll"
                  className="input"
                  value={settings.pollSeconds}
                  onChange={(event) => update({ pollSeconds: Number(event.target.value) })}
                >
                  <option value={30}>Every 30 seconds</option>
                  <option value={60}>Every minute</option>
                  <option value={120}>Every 2 minutes</option>
                  <option value={300}>Every 5 minutes</option>
                </select>
              </div>
            </div>

            <div className="source-row">
              <span className="panel-note">{syncLabel(lastSync, now)}</span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={connect}>
                Save &amp; connect
              </button>
            </div>

            {error ? (
              <div className="connect-status" data-tone="error">
                <Close size={13} />
                {error}
              </div>
            ) : status === 'live' ? (
              <div className="connect-status" data-tone="ok">
                <Check size={13} />
                {settings.source === 'nightscout'
                  ? 'Reading entries from your Nightscout site.'
                  : 'Reading entries from your JSON feed.'}
              </div>
            ) : (
              <div className="connect-status">
                <span className="live-dot" />
                {status === 'connecting' ? 'Connecting…' : 'Add a URL and connect to begin.'}
              </div>
            )}

            <p className="cors-note">
              {settings.source === 'nightscout' ? (
                <>
                  The request is made from this page, so your Nightscout site must allow CORS for
                  this origin. Use an access token rather than <code>API_SECRET</code>.
                </>
              ) : (
                <>
                  The request is made from this page, so the feed must allow CORS for this origin.
                  Times may be ISO strings or epoch milliseconds; mmol/L values are converted
                  automatically.
                </>
              )}
            </p>
          </>
        )}

        {settings.source === 'manual' && (
          <>
            <div className="source-fields">
              <div className="field">
                <label htmlFor="manual-value">Reading ({settings.unit})</label>
                <input
                  id="manual-value"
                  className="input"
                  type="number"
                  inputMode="decimal"
                  step={settings.unit === 'mmol/L' ? 0.1 : 1}
                  min={settings.unit === 'mmol/L' ? 2.2 : 40}
                  placeholder={settings.unit === 'mmol/L' ? '6.4' : '115'}
                  value={manual}
                  onChange={(event) => setManual(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') submitManual();
                  }}
                />
                <small>
                  Values are converted to mg/dL internally
                  {settings.unit === 'mmol/L' ? ` at ${MMOL_FACTOR.toFixed(2)} per mmol/L` : ''}.
                </small>
              </div>
              <button type="button" className="btn btn-primary btn-sm btn-block" onClick={submitManual}>
                Add reading
              </button>
            </div>
            <p className="source-note">
              For testing the sound only. Manual entries have no source timestamps, so the velocity
              is estimated from what you type and when you type it.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
