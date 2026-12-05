import type { VoiceId } from './audio/voices';

export type SourceId = 'demo' | 'nightscout' | 'json' | 'manual';
export type ScenarioId = 'steady' | 'drift-down' | 'drift-up' | 'rollercoaster' | 'hypo' | 'hyper';
export type UnitId = 'mg/dL' | 'mmol/L';

export interface Settings {
  low: number;
  high: number;
  volume: number;
  voice: VoiceId;
  density: number;
  smoothing: number;
  source: SourceId;
  nightscoutUrl: string;
  nightscoutToken: string;
  jsonUrl: string;
  pollSeconds: number;
  scenario: ScenarioId;
  unit: UnitId;
}

export const DEFAULT_SETTINGS: Settings = {
  low: 70,
  high: 180,
  volume: 0.55,
  voice: 'hollow',
  density: 0.55,
  smoothing: 0.35,
  source: 'demo',
  nightscoutUrl: '',
  nightscoutToken: '',
  jsonUrl: '',
  pollSeconds: 60,
  scenario: 'steady',
  unit: 'mg/dL',
};

const KEY = 'sokerisynth.settings.v1';

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Private mode or a full quota: the monitor still works for this session.
  }
}
