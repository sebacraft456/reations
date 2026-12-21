/**
 * Procedural Web Audio ambient soundscape for "En este pueblo..."
 * Synthesizes gentle mountain wind, a warm melancholic chord pad,
 * distant church bell chimes, and subtle twilight crickets — zero external files.
 */
export interface PuebloAudioMix {
  master: number; // 0..1
  wind: number; // 0..1
  chords: number; // 0..1
  bell: number; // 0..1
  crickets: number; // 0..1
}

export const DEFAULT_PUEBLO_AUDIO_MIX: PuebloAudioMix = {
  master: 0.72,
  wind: 0.45,
  chords: 0.85,
  bell: 0.75,
  crickets: 0.65,
};

class PuebloAmbientAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private chordsGain: GainNode | null = null;
  private bellGain: GainNode | null = null;
  private cricketGain: GainNode | null = null;
  private chordTimer: number | null = null;
  private cricketTimer: number | null = null;
  private lastBellBucket = -1;
  private twilightFactor = 0;
  private active = false;
  private mix: PuebloAudioMix = { ...DEFAULT_PUEBLO_AUDIO_MIX };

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

      this.chordsGain = this.ctx.createGain();
      this.chordsGain.gain.value = this.mix.chords;
      this.chordsGain.connect(this.masterGain);

      this.bellGain = this.ctx.createGain();
      this.bellGain.gain.value = this.mix.bell;
      this.bellGain.connect(this.masterGain);

      this.setupWind();
      this.setupCricketBus();
    }
    return this.ctx;
  }

  private setupWind(): void {
    if (!this.ctx || !this.masterGain) return;
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 1.4;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 300;
    filter.Q.value = 0.7;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.09 * this.mix.wind;

    noise.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    noise.start();
  }

  private setupCricketBus(): void {
    if (!this.ctx || !this.masterGain) return;
    this.cricketGain = this.ctx.createGain();
    this.cricketGain.gain.value = 0;
    this.cricketGain.connect(this.masterGain);
  }

  private applyMix(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.masterGain && this.active) {
      this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.mix.master * 0.48), now, 0.14);
    }
    if (this.windGain) {
      this.windGain.gain.setTargetAtTime(Math.max(0.0001, 0.09 * this.mix.wind), now, 0.16);
    }
    if (this.chordsGain) {
      this.chordsGain.gain.setTargetAtTime(this.mix.chords, now, 0.14);
    }
    if (this.bellGain) {
      this.bellGain.gain.setTargetAtTime(this.mix.bell, now, 0.14);
    }
    if (this.cricketGain) {
      this.cricketGain.gain.setTargetAtTime(this.twilightFactor * this.mix.crickets, now, 0.25);
    }
  }

  public setMix(next: PuebloAudioMix): void {
    this.mix = { ...next };
    this.applyMix();
  }

  private playSoftChord(chordIndex: number): void {
    if (!this.ctx || !this.chordsGain || !this.active) return;
    const chords = [
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [130.81, 196.0, 246.94, 329.63],
      [196.0, 246.94, 293.66, 329.63],
    ];
    const freqs = chords[chordIndex % chords.length];
    const now = this.ctx.currentTime;

    freqs.forEach((freq, i) => {
      if (!this.ctx || !this.chordsGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;

      filter.type = 'lowpass';
      filter.frequency.value = i === 0 ? 480 : 900;

      const peak = i === 0 ? 0.045 : 0.022;
      const delay = i * 0.14;
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.exponentialRampToValueAtTime(peak, now + delay + 0.55);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 5.2);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.chordsGain);

      osc.start(now + delay);
      osc.stop(now + delay + 5.4);
    });
  }

  public playChurchBell(force = false): void {
    const ctx = force ? this.ensureContext() : this.ctx;
    if (!ctx || !this.bellGain || (!this.active && !force)) return;
    if (force && ctx.state === 'suspended') void ctx.resume();
    if (force && !this.active && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.mix.master * 0.48), ctx.currentTime, 0.08);
    }
    const now = ctx.currentTime;
    const partials = [
      { f: 293.66, amp: 0.09, decay: 4.8 },
      { f: 587.33, amp: 0.045, decay: 3.4 },
      { f: 880.0, amp: 0.02, decay: 2.2 },
    ];
    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = p.f;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(p.amp, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
      osc.connect(gain);
      gain.connect(this.bellGain!);
      osc.start(now);
      osc.stop(now + p.decay + 0.1);
    });
  }

  private playCricketChirp(): void {
    if (!this.ctx || !this.cricketGain || !this.active) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.08;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 4150 + (Math.random() - 0.5) * 140;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.015, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      osc.connect(g);
      g.connect(this.cricketGain);
      osc.start(t);
      osc.stop(t + 0.06);
    }
  }

  public start(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    this.active = true;
    this.applyMix();

    if (this.chordTimer === null) {
      let step = 0;
      this.playSoftChord(step++);
      this.chordTimer = window.setInterval(() => {
        this.playSoftChord(step++);
      }, 5400);
    }

    if (this.cricketTimer === null) {
      this.cricketTimer = window.setInterval(() => {
        this.playCricketChirp();
      }, 1700);
    }
  }

  public updateScriptTime(scriptSec: number): void {
    if (!this.ctx || !this.active) return;
    this.twilightFactor = scriptSec >= 38.5 ? 0.55 : 0.0;
    this.applyMix();

    const bellBucket =
      scriptSec >= 0.4 && scriptSec < 2.2
        ? 0
        : scriptSec >= 28.8 && scriptSec < 30.6
        ? 1
        : scriptSec >= 45.8 && scriptSec < 47.6
        ? 2
        : -1;

    if (bellBucket !== -1 && bellBucket !== this.lastBellBucket) {
      this.lastBellBucket = bellBucket;
      this.playChurchBell();
    } else if (bellBucket === -1 && scriptSec < 0.3) {
      this.lastBellBucket = -1;
    }
  }

  public stop(): void {
    this.active = false;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.25);
    }
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.cricketTimer !== null) {
      window.clearInterval(this.cricketTimer);
      this.cricketTimer = null;
    }
  }
}

export const puebloAudio = new PuebloAmbientAudio();
