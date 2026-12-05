import { TickClock } from './clock';
import { degreeForVelocity, intervalFor, semitoneToFrequency, urgencyFor } from './scale';
import { VOICES, type VoiceId } from './voices';

export interface SonifyState {
  glucose: number;
  velocity: number;
  low: number;
  high: number;
  volume: number;
  voice: VoiceId;
  density: number;
}

export interface PulseInfo {
  semitone: number;
  urgency: number;
  velocity: number;
  at: number;
}

const SILENT_VELOCITY = 0.12;

/**
 * The sonification engine.
 *
 * A look-ahead scheduler places notes on the Web Audio clock (never on
 * setTimeout's clock), which keeps the pulse steady while the main thread
 * renders the UI. Ticks arrive from a Web Worker so a hidden tab does not
 * starve the scheduler, though browsers may still suspend the context. Notes
 * are additive sine/triangle partials through a shared low-pass filter, with a
 * generated plate reverb for space.
 */
export class Sonifier {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private wet: GainNode | null = null;
  private clock = new TickClock(80);
  private nextTime = 0;
  private smoothedVelocity = 0;
  private started = false;
  private appliedTarget = 0;

  private state: SonifyState = {
    glucose: 110,
    velocity: 0,
    low: 70,
    high: 180,
    volume: 0.6,
    voice: 'hollow',
    density: 0.55,
  };

  /** Fired for every scheduled pulse, used by the visual rail. */
  onPulse: ((info: PulseInfo) => void) | null = null;

  get playing(): boolean {
    return this.started;
  }

  update(patch: Partial<SonifyState>): void {
    this.state = { ...this.state, ...patch };
    if (this.ctx && this.master && patch.voice) {
      this.filter?.frequency.setTargetAtTime(VOICES[patch.voice].cutoff, this.ctx.currentTime, 0.1);
      this.wet?.gain.setTargetAtTime(VOICES[patch.voice].wet, this.ctx.currentTime, 0.1);
    }
    if (this.ctx && this.master && patch.volume !== undefined) {
      this.applyMasterGain();
    }
  }

  async start(): Promise<void> {
    if (!this.ctx) this.build();
    const ctx = this.ctx;
    if (!ctx) return;
    if (ctx.state === 'suspended') await ctx.resume();
    this.started = true;
    this.smoothedVelocity = this.state.velocity;
    this.nextTime = ctx.currentTime + 0.12;
    this.applyMasterGain();
    this.clock.start(() => this.tick());
  }

  async stop(): Promise<void> {
    this.started = false;
    this.clock.stop();
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(0.0001, now, 0.12);
      this.appliedTarget = 0.0001;
    }
    const ctx = this.ctx;
    if (ctx) {
      await new Promise((resolve) => window.setTimeout(resolve, 420));
      if (!this.started && ctx.state === 'running') await ctx.suspend();
    }
  }

  /** A single preview dyad, independent of the trend. */
  async ping(semitone = 7): Promise<void> {
    if (!this.ctx) this.build();
    const ctx = this.ctx;
    if (!ctx) return;
    if (ctx.state === 'suspended') await ctx.resume();
    this.applyMasterGain();
    const now = ctx.currentTime + 0.05;
    const freq = semitoneToFrequency(semitone);
    this.voice(freq, now, 1.6, 0.42, 0);
    this.voice(freq * Math.pow(2, 7 / 12), now + 0.03, 1.2, 0.13, 2);
    if (this.master) {
      this.master.gain.setTargetAtTime(this.state.volume * 0.9, now, 0.05);
      this.appliedTarget = this.state.volume * 0.9;
    }
  }

  async dispose(): Promise<void> {
    this.clock.dispose();
    this.started = false;
    if (this.ctx && this.ctx.state !== 'closed') await this.ctx.close();
    this.ctx = null;
  }

  /**
   * Wake the context when the tab becomes visible again. Chrome suspends audio
   * in a hidden tab even while the worker keeps ticking; resuming here keeps
   * the next pulse on time instead of scheduling into a frozen clock.
   */
  async resume(): Promise<void> {
    if (!this.ctx || !this.started) return;
    if (this.ctx.state === 'suspended') await this.ctx.resume();
  }

  private build(): void {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0.0001;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 18;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.02;
    compressor.release.value = 0.35;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = VOICES[this.state.voice].cutoff;
    filter.Q.value = 0.4;

    const dry = ctx.createGain();
    dry.gain.value = 0.82;

    const wet = ctx.createGain();
    wet.gain.value = VOICES[this.state.voice].wet;

    const convolver = ctx.createConvolver();
    convolver.buffer = this.impulse(ctx, 2.6, 2.8);

    filter.connect(dry).connect(master);
    filter.connect(convolver).connect(wet).connect(master);
    master.connect(compressor).connect(ctx.destination);

    this.master = master;
    this.filter = filter;
    this.wet = wet;
  }

  private impulse(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const buffer = ctx.createBuffer(2, length, rate);
    for (let channel = 0; channel < 2; channel += 1) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    return buffer;
  }

  private applyMasterGain(): void {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const silent = this.isSilent();
    const target = silent || !this.started ? 0.0001 : this.state.volume * 0.95;
    if (Math.abs(target - this.appliedTarget) < 0.002) return;
    this.appliedTarget = target;
    this.master.gain.setTargetAtTime(target, now, 0.14);
  }

  private isSilent(): boolean {
    if (!this.started) return true;
    const { glucose, low, high } = this.state;
    const stable = Math.abs(this.smoothedVelocity) < SILENT_VELOCITY;
    const inside = glucose >= low + 2 && glucose <= high - 2;
    return stable && inside;
  }

  private tick(): void {
    const ctx = this.ctx;
    if (!ctx || !this.started) return;

    // Follow the trend on every tick, even while silent, so the engine notices
    // the moment a steady line starts to move.
    this.smoothedVelocity += (this.state.velocity - this.smoothedVelocity) * 0.12;
    const urgency = urgencyFor(this.state.glucose, this.smoothedVelocity, this.state.low, this.state.high);
    const silent = this.isSilent();
    this.applyMasterGain();

    if (silent) {
      this.nextTime = ctx.currentTime + 0.05;
      return;
    }

    const horizon = ctx.currentTime + 0.3;
    if (this.nextTime < ctx.currentTime) this.nextTime = ctx.currentTime + 0.02;

    while (this.nextTime < horizon) {
      this.schedule(this.nextTime, urgency);
      this.nextTime += intervalFor(urgency, this.state.density);
    }
  }

  private schedule(when: number, urgency: number): void {
    const velocity = this.smoothedVelocity;
    const semitone = degreeForVelocity(velocity);
    const freq = semitoneToFrequency(semitone);
    const dur = 1.25 + (1 - urgency) * 1.35;
    const level = 0.42 + urgency * 0.3;

    this.voice(freq, when, dur, level, 0);
    this.voice(freq * Math.pow(2, 7 / 12), when + 0.024, dur * 0.82, level * 0.3, 3);

    if (velocity < -0.6) {
      this.voice(freq / 2, when + 0.035, dur * 1.15, level * 0.26, 0);
    }
    if (velocity > 0.6) {
      this.voice(freq * 2, when + 0.035, dur * 0.62, level * 0.15, 0);
    }

    if (urgency > 0.52) {
      // A close interval, barely detuned, reads as tension without becoming an alarm.
      const tension = velocity < 0 ? -1 : 1;
      this.voice(freq * Math.pow(2, tension / 12), when + 0.2, dur * 1.05, level * 0.2, 5);
    }

    this.onPulse?.({
      semitone,
      urgency,
      velocity,
      at: performance.now(),
    });
  }

  private voice(freq: number, when: number, duration: number, amplitude: number, detune: number): void {
    const ctx = this.ctx;
    const filter = this.filter;
    if (!ctx || !filter) return;

    const recipe = VOICES[this.state.voice];
    const pan = ctx.createStereoPanner?.();
    if (pan) {
      pan.pan.value = Math.max(-0.35, Math.min(0.35, this.smoothedVelocity / 6));
      pan.connect(filter);
    }

    for (const partial of recipe.partials) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = partial.type;
      osc.frequency.value = freq * partial.ratio;
      osc.detune.value = detune;

      const peak = Math.max(0.0002, amplitude * partial.gain);
      const attackAt = when + recipe.attack * 0.35;
      const end = when + recipe.attack + duration + recipe.release;

      env.gain.setValueAtTime(0.0001, when);
      env.gain.exponentialRampToValueAtTime(peak, attackAt + 0.06);
      env.gain.exponentialRampToValueAtTime(0.0001, end);

      osc.connect(env);
      env.connect(pan ?? filter);
      osc.start(when);
      osc.stop(end + 0.02);
      osc.onended = () => {
        osc.disconnect();
        env.disconnect();
      };
    }
  }
}
