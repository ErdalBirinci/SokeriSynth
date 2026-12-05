import { useEffect, useRef, useState } from 'react';
import { Sonifier } from '../../lib/audio/sonifier';
import { DEFAULT_SETTINGS } from '../../lib/settings';
import { Pulse, Stop } from '../Icons';

interface Keyframe {
  t: number;
  g: number;
  v: number;
}

const SCRIPT: Keyframe[] = [
  { t: 0, g: 112, v: 0 },
  { t: 1.6, g: 112, v: 0 },
  { t: 2.4, g: 108, v: -0.7 },
  { t: 4.6, g: 99, v: -1.7 },
  { t: 6.6, g: 94, v: -0.4 },
  { t: 7.4, g: 95, v: 0.1 },
  { t: 8.4, g: 100, v: 1.2 },
  { t: 10.8, g: 110, v: 1.9 },
  { t: 12.6, g: 116, v: 0.6 },
  { t: 14, g: 117, v: 0 },
  { t: 16, g: 117, v: 0 },
];

const DURATION = 16;

function sample(time: number): Keyframe {
  for (let i = 0; i < SCRIPT.length - 1; i += 1) {
    const a = SCRIPT[i];
    const b = SCRIPT[i + 1];
    if (time >= a.t && time <= b.t) {
      const k = (time - a.t) / Math.max(0.001, b.t - a.t);
      return { t: time, g: a.g + (b.g - a.g) * k, v: a.v + (b.v - a.v) * k };
    }
  }
  return SCRIPT[SCRIPT.length - 1];
}

function describe(point: Keyframe): string {
  if (Math.abs(point.v) < 0.12) return 'Silent · steady and in range';
  if (point.v < 0) return `Falling ${Math.abs(point.v).toFixed(1)} mg/dL/min · bass`;
  return `Rising ${point.v.toFixed(1)} mg/dL/min · treble`;
}

/**
 * A 16-second guided listen: steady silence, a slow fall, a recovery, then
 * silence again. Everything is synthesized live, nothing is pre-recorded.
 */
export default function DemoPlayer() {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [caption, setCaption] = useState('16 seconds · synthesized live');
  const sonifier = useRef<Sonifier | null>(null);
  const frame = useRef(0);
  const startedAt = useRef(0);
  const lastUi = useRef(0);

  useEffect(() => {
    return () => {
      window.cancelAnimationFrame(frame.current);
      void sonifier.current?.dispose();
    };
  }, []);

  const finish = async () => {
    window.cancelAnimationFrame(frame.current);
    setPlaying(false);
    setProgress(0);
    setCaption('16 seconds · synthesized live');
    await sonifier.current?.stop();
  };

  const loop = () => {
    const elapsed = (performance.now() - startedAt.current) / 1000;
    if (elapsed >= DURATION) {
      void finish();
      return;
    }
    const point = sample(elapsed);
    sonifier.current?.update({
      glucose: point.g,
      velocity: point.v,
      low: DEFAULT_SETTINGS.low,
      high: DEFAULT_SETTINGS.high,
      volume: 0.7,
      voice: 'hollow',
      density: 0.5,
    });
    if (elapsed - lastUi.current > 0.12) {
      lastUi.current = elapsed;
      setProgress(elapsed / DURATION);
      setCaption(describe(point));
    }
    frame.current = window.requestAnimationFrame(loop);
  };

  const toggle = async () => {
    if (playing) {
      await finish();
      return;
    }
    const engine = sonifier.current ?? new Sonifier();
    sonifier.current = engine;
    engine.update({
      glucose: 112,
      velocity: 0,
      low: DEFAULT_SETTINGS.low,
      high: DEFAULT_SETTINGS.high,
      volume: 0.7,
      voice: 'hollow',
      density: 0.5,
    });
    await engine.start();
    setCaption('Silent · steady and in range');
    setPlaying(true);
    setProgress(0);
    lastUi.current = 0;
    startedAt.current = performance.now();
    frame.current = window.requestAnimationFrame(loop);
  };

  return (
    <button
      type="button"
      className={`demo${playing ? ' is-playing' : ''}`}
      onClick={() => void toggle()}
      aria-pressed={playing}
      aria-label={playing ? 'Stop the sonification demo' : 'Play the 16 second sonification demo'}
    >
      <span className="demo-icon">{playing ? <Stop size={15} /> : <Pulse size={18} />}</span>
      <span className="demo-body">
        <span className="demo-title">{playing ? 'Stop the demo' : 'Hear a 16-second demo'}</span>
        <span className="demo-sub">{caption}</span>
        <span className="demo-bar" aria-hidden>
          <span style={{ width: `${Math.round(progress * 100)}%` }} />
        </span>
      </span>
    </button>
  );
}
