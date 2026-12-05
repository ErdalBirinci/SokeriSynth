import { degreeForVelocity, noteForSemitone, urgencyFor } from '../../lib/audio/scale';
import { VOICE_LIST } from '../../lib/audio/voices';
import type { Settings } from '../../lib/settings';
import { Play, Sliders, Stop, Volume, WaveMark } from '../Icons';

export interface RailPulse {
  id: number;
  semitone: number;
  urgency: number;
}

interface SonifyPanelProps {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  glucose: number | null;
  velocity: number;
  listening: boolean;
  supported: boolean;
  pulses: RailPulse[];
  onToggle: () => void;
  onPreview: () => void;
}

const SLOTS = 18;

export default function SonifyPanel({
  settings,
  update,
  glucose,
  velocity,
  listening,
  supported,
  pulses,
  onToggle,
  onPreview,
}: SonifyPanelProps) {
  const silent =
    glucose !== null &&
    Math.abs(velocity) < 0.12 &&
    glucose >= settings.low + 2 &&
    glucose <= settings.high - 2;

  const note = noteForSemitone(degreeForVelocity(velocity));
  const urgency = urgencyFor(
    glucose ?? (settings.low + settings.high) / 2,
    velocity,
    settings.low,
    settings.high,
  );

  const filled = pulses.slice(-SLOTS);
  const empties = Math.max(0, SLOTS - filled.length);
  const voice = VOICE_LIST.find((item) => item.id === settings.voice) ?? VOICE_LIST[0];

  return (
    <section className="sonify-panel" aria-label="Sonification controls">
      <div className="son-head">
        <span className="son-title">
          <WaveMark size={15} />
          Sonification
        </span>
        <span className={`son-state${listening ? ' is-live' : ''}`}>
          <i />
          {listening ? (silent ? 'Sounding · silent' : 'Sounding') : 'Paused'}
        </span>
      </div>

      <div className="son-reading">
        <div className="note-readout">
          <strong>{silent ? '—' : note.name}</strong>
          <span>{silent ? 'silence · steady and in range' : 'root + fifth'}</span>
        </div>
        <div className="son-frequency">
          <strong>{silent ? 'no notes scheduled' : `${Math.round(note.frequency)} Hz`}</strong>
          tonic A3 · {voice.name}
        </div>
      </div>

      <div className="pulse-rail" aria-hidden>
        {Array.from({ length: empties }, (_, index) => (
          <span className="pulse-empty" key={`empty-${index}`} />
        ))}
        {filled.map((pulse) => {
          const height = Math.max(
            6,
            Math.min(44, 10 + pulse.urgency * 26 + ((pulse.semitone + 15) / 34) * 8),
          );
          return (
            <span
              key={pulse.id}
              className={`pulse-bar${pulse.urgency > 0.55 ? ' is-urgent' : ''}`}
              style={{ ['--h' as string]: `${height}px` }}
            />
          );
        })}
      </div>
      <div className="pulse-axis">
        <span>past</span>
        <span>now</span>
      </div>

      <button
        type="button"
        className={`son-power${listening ? ' is-playing' : ''}`}
        onClick={onToggle}
        disabled={!supported || glucose === null}
        aria-pressed={listening}
      >
        {listening ? <Stop size={15} /> : <Play size={15} />}
        {listening ? 'Stop the sound' : 'Start the sound'}
      </button>

      {!supported && (
        <p className="son-hint">
          This browser does not expose the Web Audio API, so the synth cannot start. Try a current
          Chrome, Edge, Firefox or Safari.
        </p>
      )}

      <div className="son-controls">
        <div>
          <div className="control-head">
            <label id="voice-label">Voice</label>
            <span>{voice.name}</span>
          </div>
          <div className="voice-grid" role="group" aria-labelledby="voice-label">
            {VOICE_LIST.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`voice-btn${settings.voice === item.id ? ' is-active' : ''}`}
                onClick={() => update({ voice: item.id })}
                aria-pressed={settings.voice === item.id}
              >
                {item.name}
              </button>
            ))}
          </div>
          <p className="son-hint">{voice.blurb}</p>
        </div>

        <div>
          <div className="control-head">
            <label htmlFor="volume">Volume</label>
            <span>{Math.round(settings.volume * 100)}%</span>
          </div>
          <input
            id="volume"
            className="son-slider"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={settings.volume}
            onChange={(event) => update({ volume: Number(event.target.value) })}
          />
        </div>

        <div>
          <div className="control-head">
            <label htmlFor="density">Pulse density</label>
            <span>{Math.round(settings.density * 100)}%</span>
          </div>
          <input
            id="density"
            className="son-slider"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={settings.density}
            onChange={(event) => update({ density: Number(event.target.value) })}
          />
        </div>
      </div>

      <div className="urgency">
        <div className="urgency-head">
          <span>Urgency</span>
          <span>{Math.round(urgency * 100)}%</span>
        </div>
        <div
          className="urgency-track"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(urgency * 100)}
          aria-label="Sonification urgency"
        >
          <div className="urgency-fill" style={{ width: `${urgency * 100}%` }} />
        </div>
      </div>

      <div className="son-actions">
        <button type="button" className="son-link" onClick={onPreview} disabled={!supported}>
          <Volume size={14} />
          Preview tone
        </button>
        <span className="son-link" style={{ cursor: 'default', gap: 6 }}>
          <Sliders size={13} />
          {silent ? 'silent by design' : `${Math.round(urgency * 100)}% urgency`}
        </span>
      </div>

      <p className="son-hint">
        Silence means steady and in range. Keep this tab visible: a worker keeps the beat, but
        browsers may still suspend audio in a hidden tab.
      </p>
    </section>
  );
}
