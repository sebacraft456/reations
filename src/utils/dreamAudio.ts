/**
 * Procedural liminal-dream ambient soundscape with real-time element mixer
 * for "Pradera 35mm" (meadow3d). 100% Web Audio API — zero external files.
 */
export type DreamChordMood = 'melancholic' | 'bright' | 'deep';

export interface MeadowAudioMix {
  master: number; // 0..1
  wind: number; // 0..1
  windTone: number; // 140..620 Hz
  chords: number; // 0..1
  chordMood: DreamChordMood;
  shimmer: number; // 0..1
  chimes: number; // 0..1
  chimeIntervalSec: number; // 2..10
  steps: number; // 0..1
  reverb: number; // 0..1
}

export const DEFAULT_MEADOW_AUDIO_MIX: MeadowAudioMix = {
  master: 0.72,
  wind: 0.25,
  windTone: 220,
  chords: 0.82,
  chordMood: 'melancholic',
  shimmer: 0.55,
  chimes: 0.7,
  chimeIntervalSec: 4.2,
  steps: 0.6,
  reverb: 0.65,
};

export const MEADOW_AUDIO_PRESETS: Array<{
  id: string;
  label: string;
  mix: MeadowAudioMix;
}> = [
  {
    id: 'dream',
    label: 'Sueño suave',
    mix: DEFAULT_MEADOW_AUDIO_MIX,
  },
  {
    id: 'breeze',
    label: 'Brisa cálida',
    mix: {
      master: 0.75,
      wind: 0.45,
      windTone: 310,
      chords: 0.78,
      chordMood: 'bright',
      shimmer: 0.72,
      chimes: 0.85,
      chimeIntervalSec: 3.4,
      steps: 0.35,
      reverb: 0.72,
    },
  },
  {
    id: 'liminal',
    label: 'Liminal profundo',
    mix: {
      master: 0.82,
      wind: 0.16,
      windTone: 165,
      chords: 0.92,
      chordMood: 'deep',
      shimmer: 0.48,
      chimes: 0.45,
      chimeIntervalSec: 6.8,
      steps: 0.85,
      reverb: 0.92,
    },
  },
];

const CHORD_PROGRESSIONS: Record<DreamChordMood, number[][]> = {
  melancholic: [
    [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
    [146.83, 220.0, 261.63, 329.63, 349.23], // Dm9
    [164.81, 196.0, 246.94, 293.66, 392.0], // Em7
    [110.0, 196.0, 246.94, 261.63, 329.63], // Am9
  ],
  bright: [
    [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
    [196.0, 246.94, 293.66, 329.63, 392.0], // G6
    [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
    [146.83, 220.0, 261.63, 293.66, 349.23], // Dm7
  ],
  deep: [
    [110.0, 164.81, 196.0, 246.94, 261.63], // Am9
    [87.31, 130.81, 174.61, 220.0, 246.94], // Fmaj7#11
    [98.0, 146.83, 174.61, 220.0, 261.63], // Gm9/G
    [82.41, 123.47, 164.81, 196.0, 246.94], // Em7
  ],
};

class MeadowDreamAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbBus: ConvolverNode | null = null;
  private reverbWetGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilterL: BiquadFilterNode | null = null;
  private windFilterR: BiquadFilterNode | null = null;
  private chordsGain: GainNode | null = null;
  private shimmerGain: GainNode | null = null;
  private chimesGain: GainNode | null = null;
  private stepsGain: GainNode | null = null;
  private chordTimer: number | null = null;
  private chimeTimer: number | null = null;
  private chordStep = 0;
  private lastStepBucket = -1;
  private lastWalk = 0;
  private lastWindSpeed = 1;
  private active = false;
  private mix: MeadowAudioMix = { ...DEFAULT_MEADOW_AUDIO_MIX };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);

      this.reverbBus = this.createDreamReverb(this.ctx, 4.6, 2.3);
      this.reverbWetGain = this.ctx.createGain();
      this.reverbWetGain.gain.value = this.mix.reverb * 0.9;
      this.reverbBus.connect(this.reverbWetGain);
      this.reverbWetGain.connect(this.masterGain);

      this.chordsGain = this.ctx.createGain();
      this.chordsGain.gain.value = this.mix.chords;
      this.chordsGain.connect(this.masterGain);
      this.chordsGain.connect(this.reverbBus);

      this.chimesGain = this.ctx.createGain();
      this.chimesGain.gain.value = this.mix.chimes;
      this.chimesGain.connect(this.reverbBus);

      this.stepsGain = this.ctx.createGain();
      this.stepsGain.gain.value = this.mix.steps;
      this.stepsGain.connect(this.masterGain);
      this.stepsGain.connect(this.reverbBus);

      this.setupStereoWind();
      this.setupAiryShimmer();
    }
    return this.ctx;
  }

  private createDreamReverb(
    ctx: AudioContext,
    durationSec: number,
    decay: number
  ): ConvolverNode {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let smooth = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay) * Math.min(1, i / (ctx.sampleRate * 0.04));
        const white = Math.random() * 2 - 1;
        smooth = smooth * 0.68 + white * 0.32;
        data[i] = smooth * env * 0.85;
      }
    }
    const conv = ctx.createConvolver();
    conv.buffer = impulse;
    return conv;
  }

  private setupStereoWind(): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;

    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.018;
    this.windGain.connect(this.masterGain);

    const makeChannel = (pan: number, baseFreq: number, lfoRate: number): BiquadFilterNode => {
      const bufferSize = ctx.sampleRate * 4;
      const buf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2) * 0.9;
      }

      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = baseFreq;
      filter.Q.value = 0.65;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = lfoRate;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 90;
      lfo.connect(lfoDepth);
      lfoDepth.connect(filter.frequency);
      lfo.start();

      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;

      src.connect(filter);
      filter.connect(panner);
      panner.connect(this.windGain!);
      src.start();
      return filter;
    };

    this.windFilterL = makeChannel(-0.55, this.mix.windTone, 0.1);
    this.windFilterR = makeChannel(0.55, this.mix.windTone + 50, 0.082);
  }

  private setupAiryShimmer(): void {
    const ctx = this.ctx;
    if (!ctx || !this.reverbBus) return;

    this.shimmerGain = ctx.createGain();
    this.shimmerGain.gain.value = 0.02;
    this.shimmerGain.connect(this.reverbBus);

    const notes = [329.63, 493.88, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;

      const drift = ctx.createOscillator();
      drift.type = 'sine';
      drift.frequency.value = 0.07 + idx * 0.031;
      const driftAmt = ctx.createGain();
      driftAmt.gain.value = 1.6 + idx * 0.8;
      drift.connect(driftAmt);
      driftAmt.connect(osc.frequency);
      drift.start();

      const g = ctx.createGain();
      g.gain.value = idx === 2 ? 0.14 : 0.24;
      osc.connect(g);
      g.connect(this.shimmerGain!);
      osc.start();
    });
  }

  private applyMixToNodes(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    if (this.masterGain && this.active) {
      this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.mix.master * 0.65), now, 0.12);
    }
    if (this.reverbWetGain) {
      this.reverbWetGain.gain.setTargetAtTime(this.mix.reverb * 0.92, now, 0.15);
    }
    if (this.chordsGain) {
      this.chordsGain.gain.setTargetAtTime(this.mix.chords, now, 0.12);
    }
    if (this.chimesGain) {
      this.chimesGain.gain.setTargetAtTime(this.mix.chimes, now, 0.12);
    }
    if (this.stepsGain) {
      this.stepsGain.gain.setTargetAtTime(this.mix.steps, now, 0.12);
    }
    if (this.windGain) {
      const windLevel = (0.048 + this.lastWalk * 0.055 * Math.max(0.5, this.lastWindSpeed)) * this.mix.wind;
      this.windGain.gain.setTargetAtTime(Math.max(0.0001, windLevel), now, 0.18);
    }
    if (this.windFilterL && this.windFilterR) {
      const base = this.mix.windTone;
      this.windFilterL.frequency.setTargetAtTime(base + this.lastWalk * 120, now, 0.25);
      this.windFilterR.frequency.setTargetAtTime(base + 50 + this.lastWalk * 135, now, 0.25);
    }
    if (this.shimmerGain) {
      const shimLevel = (0.03 + this.lastWalk * 0.045) * this.mix.shimmer;
      this.shimmerGain.gain.setTargetAtTime(Math.max(0.0001, shimLevel), now, 0.2);
    }
  }

  public setMix(next: MeadowAudioMix): void {
    const intervalChanged = next.chimeIntervalSec !== this.mix.chimeIntervalSec;
    this.mix = { ...next };
    this.applyMixToNodes();
    if (intervalChanged && this.active) {
      this.restartChimeTimer();
    }
  }

  private restartChimeTimer(): void {
    if (this.chimeTimer !== null) {
      window.clearInterval(this.chimeTimer);
      this.chimeTimer = null;
    }
    const ms = Math.max(1800, this.mix.chimeIntervalSec * 1000);
    this.chimeTimer = window.setInterval(() => {
      if (this.active && this.mix.chimes > 0.01 && Math.random() < 0.85) {
        this.playMemoryChime();
      }
    }, ms);
  }

  private playLiminalChord(step: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.chordsGain || !this.active) return;

    const progression = CHORD_PROGRESSIONS[this.mix.chordMood];
    const freqs = progression[step % progression.length];
    const now = ctx.currentTime;

    freqs.forEach((baseFreq, i) => {
      [-0.45, 0.45].forEach((detuneSign) => {
        const osc = ctx.createOscillator();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.value = baseFreq;
        osc.detune.value = detuneSign * (6 + i * 1.4);

        const wow = ctx.createOscillator();
        wow.type = 'sine';
        wow.frequency.value = 0.23 + i * 0.04;
        const wowAmt = ctx.createGain();
        wowAmt.gain.value = 3.2;
        wow.connect(wowAmt);
        wowAmt.connect(osc.detune);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = i === 0 ? 340 : 680;
        filter.Q.value = 0.5;

        const gain = ctx.createGain();
        const peak = i === 0 ? 0.056 : 0.02;
        const delay = i * 0.22;
        gain.gain.setValueAtTime(0.0001, now + delay);
        gain.gain.exponentialRampToValueAtTime(peak, now + delay + 1.8);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 8.6);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.chordsGain!);

        wow.start(now + delay);
        osc.start(now + delay);
        wow.stop(now + delay + 8.8);
        osc.stop(now + delay + 8.8);
      });
    });
  }

  public triggerChimePreview(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    if (!this.active && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.mix.master * 0.65), ctx.currentTime, 0.08);
    }
    this.playMemoryChime(true);
  }

  private playMemoryChime(force = false): void {
    const ctx = this.ctx;
    if (!ctx || !this.chimesGain || (!this.active && !force)) return;

    const scale = [523.25, 659.25, 783.99, 880.0, 987.77, 1046.5, 1318.51];
    const freq = scale[Math.floor(Math.random() * scale.length)];
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    osc.frequency.exponentialRampToValueAtTime(freq * 0.994, now + 3.2);

    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.value = freq * 2.003;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.036, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);

    const overGain = ctx.createGain();
    overGain.gain.value = 0.2;

    const panner = ctx.createStereoPanner();
    panner.pan.value = (Math.random() - 0.5) * 1.1;

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(panner);
    panner.connect(this.chimesGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 3.6);
    overtone.stop(now + 3.6);
  }

  public triggerStepPreview(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    if (!this.active && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.mix.master * 0.65), ctx.currentTime, 0.08);
    }
    this.playHeavyStep(true);
  }

  private playHeavyStep(force = false): void {
    const ctx = this.ctx;
    if (!ctx || !this.stepsGain || (!this.active && !force)) return;

    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(76, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.28);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.exponentialRampToValueAtTime(0.14, now + 0.025);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    sub.connect(subGain);
    subGain.connect(this.stepsGain);

    sub.start(now);
    sub.stop(now + 0.46);
  }

  public start(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    this.active = true;
    this.applyMixToNodes();

    if (this.chordTimer === null) {
      this.playLiminalChord(this.chordStep++);
      this.chordTimer = window.setInterval(() => {
        this.playLiminalChord(this.chordStep++);
      }, 7200);
    }

    if (this.chimeTimer === null) {
      window.setTimeout(() => {
        if (this.active && this.mix.chimes > 0.01) this.playMemoryChime();
      }, 1500);
      this.restartChimeTimer();
    }
  }

  public updateProgress(progress: number, windSpeed = 1): void {
    if (!this.ctx || !this.active) return;

    const walkT = Math.max(0, Math.min(1, (progress - 0.18) / 0.82));
    this.lastWalk = 0.5 - 0.5 * Math.cos(walkT * Math.PI);
    this.lastWindSpeed = windSpeed;
    this.applyMixToNodes();

    if (this.lastWalk > 0.04 && this.lastWalk < 0.99 && this.mix.steps > 0.01) {
      const stepPhase = this.lastWalk * Math.PI * 13.0;
      const bucket = Math.floor(stepPhase / Math.PI);
      if (bucket !== this.lastStepBucket) {
        this.lastStepBucket = bucket;
        this.playHeavyStep();
      }
    } else if (progress < 0.1) {
      this.lastStepBucket = -1;
    }
  }

  public stop(): void {
    this.active = false;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.3);
    }
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.chimeTimer !== null) {
      window.clearInterval(this.chimeTimer);
      this.chimeTimer = null;
    }
  }
}

export const meadowAudio = new MeadowDreamAudio();
