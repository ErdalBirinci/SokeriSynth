import { clockLabel, formatGlucose, formatRange, type Reading, type Unit } from '../../lib/glucose';

interface TrendChartProps {
  readings: Reading[];
  low: number;
  high: number;
  unit: Unit;
}

const W = 760;
const H = 280;
const PAD = { l: 44, r: 16, t: 18, b: 30 };

interface Point {
  x: number;
  y: number;
}

function smoothPath(points: Point[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

function niceStep(span: number): number {
  const raw = span / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(Math.max(10, raw))));
  const normalized = raw / magnitude;
  const factor = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 4 ? 4 : 10;
  return Math.max(20, factor * magnitude);
}

export default function TrendChart({ readings, low, high, unit }: TrendChartProps) {
  const latest = readings[readings.length - 1];
  const end = latest?.t ?? Date.now();
  const start = end - 3 * 60 * 60_000;
  const plotW = W - PAD.l - PAD.r;
  const plotH = H - PAD.t - PAD.b;
  const points = readings.filter((reading) => reading.t >= start);

  const values = points.map((point) => point.g);
  let yMin = Math.max(40, Math.floor((Math.min(low, ...values) - 20) / 20) * 20);
  let yMax = Math.ceil((Math.max(high, ...values) + 20) / 20) * 20;
  if (yMax - yMin < 100) {
    const mid = (yMax + yMin) / 2;
    yMin = Math.max(40, Math.floor((mid - 50) / 20) * 20);
    yMax = yMin + 120;
  }

  const xOf = (t: number) => PAD.l + ((t - start) / (end - start)) * plotW;
  const yOf = (g: number) => PAD.t + (1 - (g - yMin) / (yMax - yMin)) * plotH;

  const coords = points.map((point) => ({ x: xOf(point.t), y: yOf(point.g) }));
  const line = smoothPath(coords);
  const area =
    coords.length > 0
      ? `${line} L ${coords[coords.length - 1].x.toFixed(2)} ${(PAD.t + plotH).toFixed(
          2,
        )} L ${coords[0].x.toFixed(2)} ${(PAD.t + plotH).toFixed(2)} Z`
      : '';

  const step = niceStep(yMax - yMin);
  const ticks: number[] = [];
  for (let value = Math.ceil(yMin / step) * step; value <= yMax; value += step) {
    ticks.push(value);
  }

  const bandTop = Math.max(PAD.t, yOf(high));
  const bandBottom = Math.min(PAD.t + plotH, yOf(low));

  return (
    <section className="panel" aria-label="Glucose trend chart">
      <div className="chart-head">
        <div>
          <div className="chart-title">Trend · last 3 hours</div>
          <div className="panel-note">Rate of change is smoothed before it reaches the synth.</div>
        </div>
        <div className="chart-legend">
          <span>
            <i /> glucose
          </span>
          <span>
            <i className="band" /> target
          </span>
        </div>
      </div>

      {points.length === 0 ? (
        <div className="chart-empty">
          <strong>No readings in the window yet.</strong>
          <span>
            Choose the simulator, connect Nightscout, or add a manual reading to see the curve.
          </span>
        </div>
      ) : (
        <div className="chart-body">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Glucose line chart for the last three hours">
            <defs>
              <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0f6b58" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#0f6b58" stopOpacity="0" />
              </linearGradient>
            </defs>

            {ticks.map((tick) => (
              <g key={tick}>
                <line
                  className="chart-grid"
                  x1={PAD.l}
                  x2={W - PAD.r}
                  y1={yOf(tick)}
                  y2={yOf(tick)}
                />
                <text className="chart-text" x={PAD.l - 9} y={yOf(tick) + 3.5} textAnchor="end">
                  {formatGlucose(tick, unit)}
                </text>
              </g>
            ))}

            <rect
              className="chart-band"
              x={PAD.l}
              y={bandTop}
              width={plotW}
              height={Math.max(0, bandBottom - bandTop)}
              rx="4"
            />

            <line
              className="chart-threshold"
              x1={PAD.l}
              x2={W - PAD.r}
              y1={yOf(high)}
              y2={yOf(high)}
            />
            <line
              className="chart-threshold"
              x1={PAD.l}
              x2={W - PAD.r}
              y1={yOf(low)}
              y2={yOf(low)}
            />
            <text className="chart-label" x={W - PAD.r} y={yOf(high) - 5} textAnchor="end">
              {formatGlucose(high, unit)} target
            </text>

            <path d={area} className="chart-area" />
            <path d={line} className="chart-line" />

            {latest && (
              <g>
                <circle
                  className="chart-latest-glow"
                  cx={xOf(latest.t)}
                  cy={yOf(latest.g)}
                  r="7"
                />
                <circle className="chart-latest" cx={xOf(latest.t)} cy={yOf(latest.g)} r="4.5" />
              </g>
            )}

            {[0, 0.5, 1].map((fraction) => {
              const t = start + (end - start) * fraction;
              return (
                <text
                  key={fraction}
                  className="chart-text"
                  x={PAD.l + plotW * fraction}
                  y={H - 8}
                  textAnchor={fraction === 0 ? 'start' : fraction === 1 ? 'end' : 'middle'}
                >
                  {clockLabel(t)}
                </text>
              );
            })}
          </svg>
        </div>
      )}

      <div className="chart-footer">
        <span>
          <strong>{points.length}</strong> readings in view
        </span>
        <span>Target band {formatRange(low, high, unit)}</span>
      </div>
    </section>
  );
}
