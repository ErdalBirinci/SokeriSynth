/** Synth voices. Each voice is a small additive recipe, not a sample bank. */

export type VoiceId = 'hollow' | 'warm' | 'glass';

export interface Partial {
  ratio: number;
  gain: number;
  type: OscillatorType;
}

export interface Voice {
  id: VoiceId;
  name: string;
  blurb: string;
  partials: Partial[];
  attack: number;
  release: number;
  wet: number;
  cutoff: number;
}

export const VOICES: Record<VoiceId, Voice> = {
  hollow: {
    id: 'hollow',
    name: 'Hollow',
    blurb: 'Open flue-like tone with a soft octave. The default for long sessions.',
    partials: [
      { ratio: 1, gain: 0.5, type: 'sine' },
      { ratio: 2, gain: 0.12, type: 'sine' },
      { ratio: 3, gain: 0.035, type: 'sine' },
    ],
    attack: 0.07,
    release: 1.0,
    wet: 0.3,
    cutoff: 2600,
  },
  warm: {
    id: 'warm',
    name: 'Warm',
    blurb: 'Rounded triangle body with a fifth. Denser, more present on speakers.',
    partials: [
      { ratio: 1, gain: 0.42, type: 'triangle' },
      { ratio: 1.5, gain: 0.14, type: 'sine' },
      { ratio: 2, gain: 0.07, type: 'sine' },
    ],
    attack: 0.13,
    release: 1.5,
    wet: 0.26,
    cutoff: 1900,
  },
  glass: {
    id: 'glass',
    name: 'Glass',
    blurb: 'Bell-like upper partials. Easiest to pick up from a distance.',
    partials: [
      { ratio: 1, gain: 0.36, type: 'sine' },
      { ratio: 2.76, gain: 0.1, type: 'sine' },
      { ratio: 4.1, gain: 0.045, type: 'sine' },
    ],
    attack: 0.02,
    release: 1.2,
    wet: 0.42,
    cutoff: 5200,
  },
};

export const VOICE_LIST: Voice[] = [VOICES.hollow, VOICES.warm, VOICES.glass];
