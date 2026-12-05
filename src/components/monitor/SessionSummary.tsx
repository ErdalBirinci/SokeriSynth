import { formatGlucose, type Reading, type Unit } from '../../lib/glucose';
import { summariseWindow, toCsv } from '../../lib/session';
import { Download, Pulse } from '../Icons';

interface SessionSummaryProps {
  readings: Reading[];
  low: number;
  high: number;
  unit: Unit;
}

function durationLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

function percentLabel(value: number): string {
  return `${Math.round(value)}%`;
}

export default function SessionSummary({ readings, low, high, unit }: SessionSummaryProps) {
  const stats = summariseWindow(readings, low, high);
  const hasReadings = stats.count > 0;

  const download = () => {
    const blob = new Blob([toCsv(readings)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const stamp = new Date(stats.lastAt ?? Date.now()).toISOString().slice(0, 16).replace(/[:T]/g, '-');
    link.href = url;
    link.download = `sokerisynth-${stamp}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section className="panel summary-panel" aria-label="Session summary">
      <div className="panel-head">
        <span className="panel-title">
          <Pulse size={15} />
          Session summary
        </span>
        <span className="panel-note">
          {hasReadings
            ? `${stats.count} readings · ${durationLabel(stats.durationMinutes)}`
            : 'Waiting for readings'}
        </span>
      </div>

      <div className="summary-grid">
        <div className="summary-cell">
          <small>Average</small>
          <strong>
            {hasReadings ? formatGlucose(stats.average, unit) : '—'}
            <span>{unit}</span>
          </strong>
        </div>
        <div className="summary-cell">
          <small>Variability</small>
          <strong>
            {hasReadings ? Math.round(stats.cv) : '—'}
            <span>% CV</span>
          </strong>
        </div>
        <div className="summary-cell">
          <small>Lowest</small>
          <strong>
            {stats.min === null ? '—' : formatGlucose(stats.min, unit)}
            <span>{unit}</span>
          </strong>
        </div>
        <div className="summary-cell">
          <small>Highest</small>
          <strong>
            {stats.max === null ? '—' : formatGlucose(stats.max, unit)}
            <span>{unit}</span>
          </strong>
        </div>
      </div>

      <div
        className="tir-bar"
        role="img"
        aria-label={
          hasReadings
            ? `Time in range ${percentLabel(stats.inPct)}, below ${percentLabel(
                stats.belowPct,
              )}, above ${percentLabel(stats.abovePct)}`
            : 'No readings in the window yet'
        }
      >
        <span className="tir-seg tir-low" style={{ width: `${stats.belowPct}%` }} />
        <span className="tir-seg tir-in" style={{ width: `${stats.inPct}%` }} />
        <span className="tir-seg tir-high" style={{ width: `${stats.abovePct}%` }} />
      </div>

      <ul className="tir-legend">
        <li>
          <i className="tir-low" />
          Below {percentLabel(stats.belowPct)}
        </li>
        <li>
          <i className="tir-in" />
          In range {percentLabel(stats.inPct)}
        </li>
        <li>
          <i className="tir-high" />
          Above {percentLabel(stats.abovePct)}
        </li>
      </ul>

      <div className="summary-foot">
        <span>
          {stats.gmi === null
            ? 'A GMI estimate appears after 12 readings.'
            : `GMI estimate ${stats.gmi.toFixed(1)}% · not a lab result`}
        </span>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={download}
          disabled={!hasReadings}
        >
          <Download size={13} />
          Export CSV
        </button>
      </div>
    </section>
  );
}
