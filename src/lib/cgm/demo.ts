import type { ScenarioId } from '../settings';

function noise(amount: number): number {
  return (Math.random() * 2 - 1) * amount;
}

/**
 * A deterministic-ish trend generator for the demo source.
 * Each call advances simulated time, so the monitor behaves like a CGM feed
 * without needing an account or a sensor.
 */
export class DemoSource {
  private value: number;
  private phase = 0;

  constructor(scenario: ScenarioId = 'steady', start = 112) {
    this.value = start;
    this.scenario = scenario;
  }

  scenario: ScenarioId;

  /** Advance by dt simulated minutes and return the new mg/dL value. */
  step(dt: number): number {
    switch (this.scenario) {
      case 'steady': {
        const target = 112 + Math.sin(this.phase) * 6;
        this.phase += 0.08;
        this.value += (target - this.value) * 0.18 + noise(0.5);
        break;
      }
      case 'drift-down': {
        this.value -= 0.65 * dt + noise(0.35);
        if (this.value < 64) this.value = 64 + Math.abs(noise(2));
        break;
      }
      case 'drift-up': {
        this.value += 0.6 * dt + noise(0.4);
        if (this.value > 255) this.value = 255 - Math.abs(noise(2));
        break;
      }
      case 'rollercoaster': {
        const target = 145 + Math.sin(this.phase) * 82;
        this.phase += 0.16;
        this.value += (target - this.value) * 0.22 + noise(0.8);
        break;
      }
      case 'hypo': {
        this.value += (56 - this.value) * 0.16 + noise(0.5);
        break;
      }
      case 'hyper': {
        this.value += (238 - this.value) * 0.16 + noise(0.7);
        break;
      }
    }
    this.value = Math.max(40, Math.min(350, this.value));
    return this.value;
  }
}
