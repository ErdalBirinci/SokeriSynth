import { useEffect, useRef, useState } from 'react';
import { Sonifier } from '../../lib/audio/sonifier';

interface Row {
  id: string;
  label: string;
  semitone: number | null;
  note: string;
  x: number;
}

const ROWS: Row[] = [
  { id: 'rise-fast', label: 'Rising fast', semitone: 19, note: 'E5 · 659 Hz', x: 90 },
  { id: 'rise', label: 'Rising', semitone: 7, note: 'E4 · 330 Hz', x: 72 },
  { id: 'steady', label: 'Steady', semitone: null, note: 'silence', x: 50 },
  { id: 'fall', label: 'Falling', semitone: -7, note: 'D3 · 147 Hz', x: 28 },
  { id: 'fall-fast', label: 'Falling fast', semitone: -15, note: 'F♯2 · 93 Hz', x: 9 },
];

/** A tiny interactive pitch ladder: pick a trend, hear its interval. */
export default function PitchLadder() {
  const [active, setActive] = useState<string | null>(null);
  const sonifier = useRef<Sonifier | null>(null);

  useEffect(() => {
    return () => {
      void sonifier.current?.dispose();
    };
  }, []);

  const play = async (row: Row) => {
    setActive(row.id);
    window.setTimeout(() => setActive((current) => (current === row.id ? null : current)), 1400);
    if (row.semitone === null) return;
    const engine = sonifier.current ?? new Sonifier();
    sonifier.current = engine;
    engine.update({ volume: 0.65, voice: 'hollow' });
    await engine.ping(row.semitone);
  };

  return (
    <div>
      <div className="ladder">
        {ROWS.map((row) => (
          <button
            key={row.id}
            type="button"
            className={`ladder-row${active === row.id ? ' is-active' : ''}${
              row.semitone === null ? ' is-silent' : ''
            }`}
            onClick={() => void play(row)}
            aria-label={
              row.semitone === null
                ? 'Steady: the monitor stays silent'
                : `${row.label}: play ${row.note}`
            }
          >
            <span className="ladder-label">{row.label}</span>
            <span
              className="ladder-track"
              style={{ '--x': row.x } as React.CSSProperties}
              aria-hidden
            />
            <span className="ladder-note">{row.note}</span>
          </button>
        ))}
      </div>
      <p className="ladder-hint">
        Tap a row to hear it. Tonic A3 · minor-pentatonic ladder · the fifth is always added.
      </p>
    </div>
  );
}
