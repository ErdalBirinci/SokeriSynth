import {
  formatGlucose,
  formatRange,
  formatVelocity,
  timeInRange,
  trendFor,
  type Reading,
  type Unit,
} from '../../lib/glucose';

interface ReadingPanelProps {
  readings: Reading[];
  glucose: number | null;
  velocity: number;
  low: number;
  high: number;
  unit: Unit;
  sourceLabel: string;
  now: number;
}

function relativeLabel(t: number, now: number): string {
  const seconds = Math.max(0, Math.round((now - t) / 1000));
  if (seconds < 45) return 'Updated just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `Updated ${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  return `Updated ${hours} h ago`;
}

export default function ReadingPanel({
  readings,
  glucose,
  velocity,
  low,
  high,
  unit,
  sourceLabel,
  now,
}: ReadingPanelProps) {
  const trend = trendFor(velocity);
  const latest = readings[readings.length - 1];
  const zone = glucose === null ? 'none' : glucose < low ? 'low' : glucose > high ? 'high' : 'in';

  const cutoff = (latest?.t ?? now) - 15 * 60_000;
  const earlier = [...readings].reverse().find((reading) => reading.t <= cutoff);
  const delta = latest && earlier ? latest.g - earlier.g : null;

  const range = Math.round(timeInRange(readings, low, high));
  const deltaValue =
    delta === null
      ? '—'
      : `${delta > 0.4 ? '+' : ''}${formatGlucose(delta, unit)}`;
  const unitShort = unit === 'mmol/L' ? 'mmol/L' : 'mg/dL';
  const rawVelocity = unit === 'mmol/L' ? velocity / 18.0182 : velocity;
  const velocityNumber = (Math.abs(rawVelocity) < 0.05 ? 0 : rawVelocity).toFixed(
    unit === 'mmol/L' ? 2 : 1,
  );

  const zoneTag =
    zone === 'low'
      ? { label: 'Below range', className: 'tag tag--rose' }
      : zone === 'high'
        ? { label: 'Above range', className: 'tag tag--amber' }
        : zone === 'in'
          ? { label: 'In range', className: 'tag tag--brand' }
          : { label: 'Waiting for data', className: 'tag' };

  return (
    <section className="panel reading-panel" aria-label="Current glucose">
      <div className="reading-head">
        <span className="reading-label">
          Current glucose
          <span className="panel-note">· {sourceLabel}</span>
        </span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span className={zoneTag.className}>{zoneTag.label}</span>
          <span className="tag">{formatRange(low, high, unit)}</span>
        </div>
      </div>

      <div className="reading-main">
        <div>
          <div
            className={`reading-value${zone === 'low' ? ' is-low' : zone === 'high' ? ' is-high' : ''}`}
          >
            {glucose === null ? '––' : formatGlucose(glucose, unit)}
            <span className="reading-unit">{unitShort}</span>
          </div>
          <div className="panel-note" style={{ marginTop: 8 }}>
            {latest ? relativeLabel(latest.t, now) : 'No readings yet'}
          </div>
        </div>

        <div className="reading-side">
          <span className="trend-chip" data-tone={trend.tone}>
            <span className="arrow">{trend.arrow}</span>
            {trend.label}
          </span>
          <span className="velocity">
            {formatVelocity(velocity, unit)}
          </span>
        </div>
      </div>

      <div className="reading-stats">
        <div className="stat">
          <small>Rate of change</small>
          <strong>
            {velocityNumber} <span>{unitShort}/min</span>
          </strong>
        </div>
        <div className="stat">
          <small>15-min change</small>
          <strong>
            {deltaValue} <span>{delta === null ? '' : unitShort}</span>
          </strong>
        </div>
        <div className="stat">
          <small>In range</small>
          <strong>
            {readings.length ? range : '—'} <span>last 3 h</span>
          </strong>
        </div>
      </div>
    </section>
  );
}
