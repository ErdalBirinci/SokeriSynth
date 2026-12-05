import { useEffect, useState } from 'react';
import { MMOL_FACTOR, fromDisplay } from '../../lib/glucose';
import type { Settings } from '../../lib/settings';
import { Sliders } from '../Icons';

interface TargetsPanelProps {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
}

function toDisplay(mgdl: number, unit: Settings['unit']): string {
  return unit === 'mmol/L' ? (mgdl / MMOL_FACTOR).toFixed(1) : String(Math.round(mgdl));
}

export default function TargetsPanel({ settings, update }: TargetsPanelProps) {
  const [lowDraft, setLowDraft] = useState(() => toDisplay(settings.low, settings.unit));
  const [highDraft, setHighDraft] = useState(() => toDisplay(settings.high, settings.unit));

  useEffect(() => {
    setLowDraft(toDisplay(settings.low, settings.unit));
    setHighDraft(toDisplay(settings.high, settings.unit));
  }, [settings.low, settings.high, settings.unit]);

  const commitLow = () => {
    const parsed = Number(lowDraft);
    if (!Number.isFinite(parsed)) {
      setLowDraft(toDisplay(settings.low, settings.unit));
      return;
    }
    const mg = Math.round(
      Math.min(Math.max(fromDisplay(parsed, settings.unit), 50), Math.min(130, settings.high - 10)),
    );
    update({ low: mg });
    setLowDraft(toDisplay(mg, settings.unit));
  };

  const commitHigh = () => {
    const parsed = Number(highDraft);
    if (!Number.isFinite(parsed)) {
      setHighDraft(toDisplay(settings.high, settings.unit));
      return;
    }
    const mg = Math.round(
      Math.min(Math.max(fromDisplay(parsed, settings.unit), Math.max(90, settings.low + 10)), 350),
    );
    update({ high: mg });
    setHighDraft(toDisplay(mg, settings.unit));
  };

  const smoothingCopy =
    settings.smoothing < 0.25
      ? 'Responsive: the line follows the last few readings closely.'
      : settings.smoothing < 0.55
        ? 'Balanced: a little inertia, but a real change still turns the notes.'
        : 'Calm: slow to change, fewer pitch jumps on noisy sensors.';

  return (
    <section className="panel" aria-label="Targets and smoothing">
      <div className="panel-head">
        <span className="panel-title">
          <Sliders size={15} />
          Targets &amp; feel
        </span>
        <div className="segmented" role="group" aria-label="Glucose units">
          {(['mg/dL', 'mmol/L'] as const).map((unit) => (
            <button
              key={unit}
              type="button"
              className={`seg${settings.unit === unit ? ' is-active' : ''}`}
              onClick={() => update({ unit })}
              aria-pressed={settings.unit === unit}
            >
              {unit}
            </button>
          ))}
        </div>
      </div>

      <div className="form-grid">
        <div className="field">
          <label htmlFor="target-low">Target low</label>
          <input
            id="target-low"
            className="input"
            type="number"
            inputMode="decimal"
            step={settings.unit === 'mmol/L' ? 0.1 : 1}
            value={lowDraft}
            onChange={(event) => setLowDraft(event.target.value)}
            onBlur={commitLow}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
            }}
          />
          <small>
            {settings.unit} · clamp 50–130 mg/dL
          </small>
        </div>
        <div className="field">
          <label htmlFor="target-high">Target high</label>
          <input
            id="target-high"
            className="input"
            type="number"
            inputMode="decimal"
            step={settings.unit === 'mmol/L' ? 0.1 : 1}
            value={highDraft}
            onChange={(event) => setHighDraft(event.target.value)}
            onBlur={commitHigh}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
            }}
          />
          <small>
            {settings.unit} · clamp 90–350 mg/dL
          </small>
        </div>
      </div>

      <div className="slider-row">
        <div className="slider-label">
          <label htmlFor="smoothing">Trend smoothing</label>
          <span>{Math.round(settings.smoothing * 100)}%</span>
        </div>
        <input
          id="smoothing"
          type="range"
          min={0}
          max={0.8}
          step={0.05}
          value={settings.smoothing}
          onChange={(event) => update({ smoothing: Number(event.target.value) })}
        />
        <p className="settings-hint">{smoothingCopy}</p>
      </div>

      <p className="settings-hint">
        Range and smoothing shape the sonification only. Your CGM&apos;s own target range and alarms
        remain authoritative. Settings stay in this browser.
      </p>
    </section>
  );
}
