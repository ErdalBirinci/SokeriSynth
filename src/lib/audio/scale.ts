/**
 * Musical materials for the sonification engine.
 *
 * Everything is derived from one minor-pentatonic ladder so that any two
 * notes the monitor can play are consonant. There are no wrong notes:
 * the trend decides the register, the urgency decides the density.
 */

export const A3 = 220;
export const LADDER = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Map a rate of change (mg/dL per minute) to a signed semitone offset.
 * Falls move down the ladder, rises move up, and the magnitude is scaled
 * so a gentle drift stays close to the tonic.
 */
export function degreeForVelocity(velocity: number): number {
  const magnitude = Math.abs(velocity);
  if (magnitude < 0.12) return 0;
  const capped = Math.min(magnitude, 4);
  const step = clamp(Math.round((capped / 3) * 7), 1, 8);
  return (velocity < 0 ? -1 : 1) * LADDER[step];
}

/**
 * A single 0..1 value describing how much attention the current state deserves.
 * Used for pulse density, timbre tension and how much of the master volume opens.
 */
export function urgencyFor(
  glucose: number,
  velocity: number,
  low: number,
  high: number,
): number {
  const speed = Math.min(Math.abs(velocity) / 2.5, 1) * 0.75;

  let excursion = 0;
  if (glucose < low) {
    excursion = Math.min((low - glucose) / Math.max(24, low * 0.35), 1);
  } else if (glucose > high) {
    excursion = Math.min((glucose - high) / Math.max(40, high * 0.3), 1);
  }
  const danger = excursion > 0 ? 0.3 + excursion * 0.7 : 0;

  return clamp(Math.max(speed, danger), 0, 1);
}

/** Seconds between pulses. Calm drift breathes, urgency presses forward. */
export function intervalFor(urgency: number, density: number): number {
  const base = 1500 - 1020 * clamp(urgency, 0, 1);
  const densityFactor = 0.85 + clamp(density, 0, 1) * 0.55;
  return (base / densityFactor) / 1000;
}

export function semitoneToFrequency(semitone: number): number {
  return A3 * Math.pow(2, semitone / 12);
}

// Indexed by MIDI pitch class, where 0 is C and 9 is A.
const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

export interface NoteInfo {
  name: string;
  octave: number;
  frequency: number;
}

/** Name a semitone offset from the A3 tonic (MIDI 57). */
export function noteForSemitone(semitone: number): NoteInfo {
  const midi = 57 + semitone;
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return { name: `${name}${octave}`, octave, frequency: semitoneToFrequency(semitone) };
}
