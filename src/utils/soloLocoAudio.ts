/**
 * Continuous 150s Web Audio score & realistic foley engine for Capítulo 1: "Solo un loco":
 * - 0.00 -> 0.036: Pradera dream wind & Fmaj7 pad
 * - 0.036: Hard dry cut killing dream music
 * - 0.036 -> 0.155: Quiet groggy bedroom & hallway footsteps
 * - 0.155 -> 0.215: Warm golden kitchen skillet murmur & coffee sip
 * - 0.215 -> 0.26: Entry foyer coat rustle & door latch
 * - 0.26 -> 0.335: Horizontal sidewalk rush & monumental ticking tower clock
 * - 0.335 -> 0.395: Stretched uneasy silence under cold bus shelter
 * - 0.395: Bus air brake hiss + doors folding open
 * - 0.482: Doors hiss shut + heavy mechanical jolt
 * - 0.495 -> 0.585: Diesel engine rumble + echoing tower clock tick-tock & distant bell
 * - 0.595 -> 0.675: Bloque 1 — Continuous bus exit, bleak city block & right turn onto crosswalk
 * - 0.675 -> 0.735: Bloque 2 — Ordinary sighting: optical zoom & subtle realistic daylight warmth
 * - 0.735 -> 0.835: Bloque 3 — Multi-block sprint, dense umbrella crowd & near-miss braking sedan
 * - 0.835 -> 0.935: Bloque 4 — Defeated stop, sigh, 180° walk back & revolving doors into lobby
 * - 0.935 -> 1.000: Coda — Top-floor monolith office -> quiet moonlight window finale
 */
export interface SoloLocoAudioMix {
  master: number;
  ambience: number;
  pad: number;
  melody: number;
  sfx: number;
  reverb: number;
}

export const DEFAULT_SOLOLOCO_AUDIO_MIX: SoloLocoAudioMix = {
  master: 0.76,
  ambience: 0.42,
  pad: 0.68,
  melody: 0.62,
  sfx: 0.78,
  reverb: 0.76,
};

class SoloLocoScoreEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbBus: ConvolverNode | null = null;
  private reverbWet: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private ambienceFilter: BiquadFilterNode | null = null;
  private kitchenGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private fluorOsc: OscillatorNode | null = null;
  private fluorGain: GainNode | null = null;
  private padGain: GainNode | null = null;
  private melodyGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private chordTimer: number | null = null;
  private active = false;
  private currentZone = -1;

  // One-shot cues
  private wakeCutDone = false;
  private sheetDone = false;
  private cupDone = false;
  private coatDone = false;
  private doorDone = false;
  private brakeOpenDone = false;
  private brakeCloseDone = false;
  private brakeExitDone = false;
  private bellTollDone = false;
  private carHornDone = false;
  private sighDone = false;
  private revDoorDone = false;
  private elevChimeDone = false;
  private lastStepBucket = -1;
  private lastTickBucket = -1;
  private mix: SoloLocoAudioMix = { ...DEFAULT_SOLOLOCO_AUDIO_MIX };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);

      this.reverbBus = this.createReverb(this.ctx, 4.0, 2.0);
      this.reverbWet = this.ctx.createGain();
      this.reverbWet.gain.value = this.mix.reverb * 0.85;
      this.reverbBus.connect(this.reverbWet);
      this.reverbWet.connect(this.masterGain);

      this.padGain = this.ctx.createGain();
      this.padGain.gain.value = this.mix.pad;
      this.padGain.connect(this.masterGain);
      this.padGain.connect(this.reverbBus);

      this.melodyGain = this.ctx.createGain();
      this.melodyGain.gain.value = this.mix.melody;
      this.melodyGain.connect(this.reverbBus);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.mix.sfx;
      this.sfxGain.connect(this.masterGain);

      this.setupAmbience();
      this.setupKitchenSizzle();
      this.setupBusEngine();
      this.setupFluorescentHum();
    }
    return this.ctx;
  }

  private createReverb(ctx: AudioContext, durationSec: number, decay: number): ConvolverNode {
    const len = Math.floor(ctx.sampleRate * durationSec);
    const impulse = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let s = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        s = s * 0.68 + (Math.random() * 2 - 1) * 0.32;
        data[i] = s * Math.pow(1 - t, decay) * 0.82;
      }
    }
    const conv = ctx.createConvolver();
    conv.buffer = impulse;
    return conv;
  }

  private setupAmbience(): void {
    const ctx = this.ctx!;
    const size = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    for (let i = 0; i < size; i++) {
      b0 = 0.99 * b0 + (Math.random() * 2 - 1) * 0.04;
      data[i] = b0 * 1.15;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    this.ambienceFilter = ctx.createBiquadFilter();
    this.ambienceFilter.type = 'lowpass';
    this.ambienceFilter.frequency.value = 160;

    this.ambienceGain = ctx.createGain();
    this.ambienceGain.gain.value = 0.02 * this.mix.ambience;

    src.connect(this.ambienceFilter);
    this.ambienceFilter.connect(this.ambienceGain);
    this.ambienceGain.connect(this.masterGain!);
    src.start();
  }

  private setupKitchenSizzle(): void {
    const ctx = this.ctx!;
    const size = ctx.sampleRate * 2.5;
    const buf = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < size; i++) {
      const pop = Math.random() > 0.996 ? (Math.random() * 2 - 1) * 0.3 : 0;
      data[i] = (Math.random() * 2 - 1) * 0.13 + pop;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 3000;
    band.Q.value = 0.9;
    this.kitchenGain = ctx.createGain();
    this.kitchenGain.gain.value = 0.0001;
    src.connect(band);
    band.connect(this.kitchenGain);
    this.kitchenGain.connect(this.masterGain!);
    src.start();
  }

  private setupBusEngine(): void {
    const ctx = this.ctx!;
    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 46;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 110;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0.0001;
    this.engineOsc.connect(filt);
    filt.connect(this.engineGain);
    this.engineGain.connect(this.masterGain!);
    this.engineOsc.start();
  }

  /** Sterile harsh fluorescent ballast hum inside the top-floor monolith office. */
  private setupFluorescentHum(): void {
    const ctx = this.ctx!;
    this.fluorOsc = ctx.createOscillator();
    this.fluorOsc.type = 'sine';
    this.fluorOsc.frequency.value = 120;
    this.fluorGain = ctx.createGain();
    this.fluorGain.gain.value = 0.0001;
    this.fluorOsc.connect(this.fluorGain);
    this.fluorGain.connect(this.masterGain!);
    this.fluorOsc.start();
  }

  private applyMix(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.masterGain && this.active) {
      this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.mix.master * 0.56), now, 0.14);
    }
    if (this.reverbWet) this.reverbWet.gain.setTargetAtTime(this.mix.reverb * 0.85, now, 0.16);
    if (this.melodyGain) this.melodyGain.gain.setTargetAtTime(this.mix.melody, now, 0.14);
    if (this.sfxGain) this.sfxGain.gain.setTargetAtTime(this.mix.sfx, now, 0.14);
  }

  public setMix(next: SoloLocoAudioMix): void {
    this.mix = { ...next };
    this.applyMix();
  }

  private playZoneChord(): void {
    const ctx = this.ctx;
    if (!ctx || !this.padGain || !this.active) return;
    if (this.currentZone === 1 || this.currentZone === 2 || this.currentZone === 11) return;
    const now = ctx.currentTime;
    const freqs =
      this.currentZone === 0 || this.currentZone === 9
        ? [174.61, 220.0, 261.63, 329.63] // Warm golden Fmaj7 (Dream & Ella sighting!)
        : this.currentZone === 12
        ? [220.0, 261.63, 329.63, 392.0, 493.88] // Soft forgiving moonlight Am9 shimmer
        : this.currentZone === 3
        ? [130.81, 196.0, 246.94, 293.66]
        : [110.0, 164.81, 196.0, 233.08];

    const vol =
      this.currentZone === 9 || this.currentZone === 12
        ? 0.044
        : this.currentZone === 0
        ? 0.04
        : this.currentZone === 3
        ? 0.022
        : 0.026;
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = i === 0 || this.currentZone === 12 ? 'sine' : 'triangle';
      o.frequency.value = f;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = this.currentZone === 9 || this.currentZone === 12 ? 780 : 380;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(i === 0 ? vol : vol * 0.45, now + 0.95);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 5.2);
      o.connect(filt);
      filt.connect(g);
      g.connect(this.padGain!);
      o.start(now);
      o.stop(now + 5.4);
    });
  }

  public triggerAlarmPreview(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    if (ctx.state === 'suspended') void ctx.resume();
    if (!this.active && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.mix.master * 0.56), ctx.currentTime, 0.05);
    }
    const now = ctx.currentTime;
    const thud = ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(98, now);
    thud.frequency.exponentialRampToValueAtTime(32, now + 0.16);
    const thudG = ctx.createGain();
    thudG.gain.setValueAtTime(0.0001, now);
    thudG.gain.exponentialRampToValueAtTime(0.28, now + 0.008);
    thudG.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    thud.connect(thudG);
    thudG.connect(this.sfxGain);
    thud.start(now);
    thud.stop(now + 0.24);
  }

  private playNoiseBurst(dur: number, centerHz: number, q: number, peak: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain || !this.active) return;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = centerHz;
    filt.Q.value = q;
    const now = ctx.currentTime;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(peak, now + Math.min(0.08, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  private playFootstep(heavy = false, running = false): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain || !this.active) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = heavy || running ? 'sine' : 'triangle';
    o.frequency.setValueAtTime((running ? 112 : heavy ? 95 : 116) + Math.random() * 14, now);
    o.frequency.exponentialRampToValueAtTime(running ? 34 : heavy ? 36 : 48, now + 0.1);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(running ? 0.11 : heavy ? 0.08 : 0.068, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    o.connect(g);
    g.connect(this.sfxGain);
    o.start(now);
    o.stop(now + 0.14);
  }

  private playGiantClockTick(isTock = false, proximity = 1.0): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain || !this.reverbBus || !this.active) return;
    const now = ctx.currentTime;
    const vol = Math.min(1.0, Math.max(0.35, proximity));
    const thud = ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(isTock ? 112 : 134, now);
    thud.frequency.exponentialRampToValueAtTime(isTock ? 38 : 44, now + 0.22);
    const thudG = ctx.createGain();
    thudG.gain.setValueAtTime(0.0001, now);
    thudG.gain.exponentialRampToValueAtTime(0.24 * vol, now + 0.006);
    thudG.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    thud.connect(thudG);
    thudG.connect(this.sfxGain);
    thudG.connect(this.reverbBus);
    thud.start(now);
    thud.stop(now + 0.45);
    const freqs = isTock ? [196, 318] : [248, 392];
    freqs.forEach((f, idx) => {
      const o = ctx.createOscillator();
      o.type = idx === 0 ? 'triangle' : 'sawtooth';
      o.frequency.setValueAtTime(f, now);
      o.frequency.exponentialRampToValueAtTime(f * 0.94, now + 0.35);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = f * 1.1;
      bp.Q.value = idx === 0 ? 3.2 : 5.5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime((idx === 0 ? 0.12 : 0.045) * vol, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      o.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain!);
      g.connect(this.reverbBus!);
      o.start(now);
      o.stop(now + 0.52);
    });
    this.playNoiseBurst(0.06, isTock ? 520 : 680, 2.8, 0.095 * vol);
  }

  private playTowerBellToll(): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain || !this.reverbBus || !this.active) return;
    const now = ctx.currentTime;
    [{ f: 110, a: 0.18, d: 4.6 }, { f: 220, a: 0.1, d: 3.4 }, { f: 261.63, a: 0.075, d: 2.9 }].forEach((p) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = p.f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(p.a * this.mix.sfx, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + p.d);
      o.connect(g);
      g.connect(this.sfxGain!);
      g.connect(this.reverbBus!);
      o.start(now);
      o.stop(now + p.d + 0.1);
    });
  }

  /** Sudden screeching brakes, dual-tone car horn blast & rushing air whoosh for Bloque 3 near-miss! */
  private playCarNearMiss(): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain || !this.active) return;
    const now = ctx.currentTime;

    // Tire brake screech (high descending resonant bandpass noise)
    this.playNoiseBurst(0.95, 2150, 7.5, 0.14);

    // Dual-tone urgent city car horn (392Hz + 493.88Hz sawtooth through warm lowpass)
    [392, 493.88].forEach((f) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, now + 0.08);
      o.frequency.linearRampToValueAtTime(f * 0.96, now + 0.72); // Doppler shift passing inches away!
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1400;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.11 * this.mix.sfx, now + 0.11);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);
      o.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain!);
      o.start(now + 0.08);
      o.stop(now + 0.82);
    });

    // Rushing air push past camera lens
    this.playNoiseBurst(0.45, 520, 1.2, 0.13);
  }

  /** Slow, heavy, audible defeated exhale/sigh when protagonist stops running in Bloque 4. */
  private playDefeatedSigh(): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain || !this.active) return;
    const now = ctx.currentTime;
    const dur = 1.95;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.6;
    bp.frequency.setValueAtTime(640, now);
    bp.frequency.exponentialRampToValueAtTime(250, now + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.16 * this.mix.sfx, now + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  private playElevatorChime(): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain || !this.reverbBus || !this.active) return;
    const now = ctx.currentTime;
    [880, 659.25].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + i * 0.24);
      g.gain.exponentialRampToValueAtTime(0.075 * this.mix.sfx, now + i * 0.24 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.24 + 1.2);
      o.connect(g);
      g.connect(this.sfxGain!);
      g.connect(this.reverbBus!);
      o.start(now + i * 0.24);
      o.stop(now + i * 0.24 + 1.25);
    });
  }

  public start(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') void ctx.resume();
    this.active = true;
    this.applyMix();
    if (this.chordTimer === null) {
      this.playZoneChord();
      this.chordTimer = window.setInterval(() => {
        this.playZoneChord();
      }, 4800);
    }
  }

  public updateProgress(progress: number): void {
    if (!this.ctx || !this.active) return;
    const now = this.ctx.currentTime;

    if (progress < 0.012) {
      this.wakeCutDone = false;
      this.sheetDone = false;
      this.cupDone = false;
      this.coatDone = false;
      this.doorDone = false;
      this.brakeOpenDone = false;
      this.brakeCloseDone = false;
      this.brakeExitDone = false;
      this.bellTollDone = false;
      this.carHornDone = false;
      this.sighDone = false;
      this.revDoorDone = false;
      this.elevChimeDone = false;
      this.lastStepBucket = -1;
      this.lastTickBucket = -1;
    }

    const zone =
      progress < 0.036
        ? 0
        : progress < 0.115
        ? 1
        : progress < 0.155
        ? 2
        : progress < 0.215
        ? 3
        : progress < 0.26
        ? 4
        : progress < 0.335
        ? 5
        : progress < 0.395
        ? 6
        : progress < 0.495
        ? 7
        : progress < 0.595
        ? 8
        : progress < 0.676
        ? 5 // Bloque 1: Seamless bus exit down steps, bleak city block & right turn onto Crosswalk 1
        : progress < 0.722
        ? 9 // Bloque 2: Subtle ordinary sighting & soft optical zoom
        : progress < 0.842
        ? 10 // Bloque 3: Hurried multi-block sidewalk & crosswalk chase through dense umbrella crowd
        : progress < 0.938
        ? 11 // Bloque 4: Exhausted stop, sigh, true 180° return route & revolving doors into lobby
        : progress < 0.964
        ? 11 // Coda: Monolith top-floor office
        : 12; // Moonlight full-moon finale

    if (progress >= 0.036 && progress < 0.055 && !this.wakeCutDone) {
      this.wakeCutDone = true;
      if (this.padGain) {
        this.padGain.gain.cancelScheduledValues(now);
        this.padGain.gain.setValueAtTime(0.0001, now);
      }
      this.triggerAlarmPreview();
    }
    if (zone !== this.currentZone) {
      this.currentZone = zone;
      this.playZoneChord();
    }
    if (this.padGain) {
      const pTarget =
        zone === 1 || zone === 2 || zone === 11
          ? 0.0001
          : zone === 0 || zone === 9 || zone === 12
          ? this.mix.pad * 0.95
          : this.mix.pad * 0.52;
      this.padGain.gain.setTargetAtTime(Math.max(0.0001, pTarget), now, zone === 1 ? 0.04 : 0.65);
    }

    if (progress >= 0.048 && progress < 0.07 && !this.sheetDone) {
      this.sheetDone = true;
      this.playNoiseBurst(0.9, 680, 1.0, 0.045);
    }
    if (progress >= 0.185 && progress < 0.205 && !this.cupDone) {
      this.cupDone = true;
      this.playNoiseBurst(0.65, 1100, 1.4, 0.025);
    }
    if (progress >= 0.232 && progress < 0.25 && !this.coatDone) {
      this.coatDone = true;
      this.playNoiseBurst(0.95, 480, 0.85, 0.072);
    }
    if (progress >= 0.246 && progress < 0.262 && !this.doorDone) {
      this.doorDone = true;
      this.playNoiseBurst(0.18, 1650, 2.2, 0.07);
    }
    if (progress >= 0.392 && progress < 0.41 && !this.brakeOpenDone) {
      this.brakeOpenDone = true;
      this.playNoiseBurst(1.3, 2900, 0.7, 0.12);
    }
    if (progress >= 0.48 && progress < 0.495 && !this.brakeCloseDone) {
      this.brakeCloseDone = true;
      this.playNoiseBurst(0.95, 2600, 0.8, 0.1);
      this.triggerAlarmPreview();
    }
    if (progress >= 0.53 && progress < 0.555 && !this.bellTollDone) {
      this.bellTollDone = true;
      this.playTowerBellToll();
    }
    if (progress >= 0.585 && progress < 0.602 && !this.brakeExitDone) {
      this.brakeExitDone = true;
      this.playNoiseBurst(1.15, 2750, 0.75, 0.11);
    }
    if (progress >= 0.785 && progress < 0.805 && !this.carHornDone) {
      this.carHornDone = true;
      this.playCarNearMiss();
    }
    if (progress >= 0.844 && progress < 0.865 && !this.sighDone) {
      this.sighDone = true;
      this.playDefeatedSigh();
    }
    if (progress >= 0.922 && progress < 0.934 && !this.revDoorDone) {
      this.revDoorDone = true;
      this.playNoiseBurst(0.85, 360, 0.9, 0.065);
    }
    if (progress >= 0.94 && progress < 0.955 && !this.elevChimeDone) {
      this.elevChimeDone = true;
      this.playElevatorChime();
    }

    // Footsteps (hallway, city rush, Bloque 3 hurried chase, and Bloque 4 heavy dragging walk back!)
    if (zone === 2) {
      const b = Math.floor((progress - 0.115) * 140);
      if (b !== this.lastStepBucket && b >= 0) {
        this.lastStepBucket = b;
        this.playFootstep(false, false);
      }
    } else if (zone === 5) {
      const b = Math.floor(progress * 240);
      if (b !== this.lastStepBucket && b >= 0) {
        this.lastStepBucket = b;
        this.playFootstep(true, false);
      }
    } else if (zone === 10) {
      const b = Math.floor((progress - 0.722) * 350);
      if (b !== this.lastStepBucket && b >= 0) {
        this.lastStepBucket = b;
        this.playFootstep(true, true);
      }
    } else if (progress >= 0.86 && progress < 0.934) {
      const b = Math.floor((progress - 0.86) * 130);
      if (b !== this.lastStepBucket && b >= 0) {
        this.lastStepBucket = b;
        this.playFootstep(true, false);
      }
    }

    // Monumental slow heavy tower clock TICK... TOCK...
    if ((progress >= 0.305 && progress < 0.336) || (progress >= 0.50 && progress < 0.585)) {
      const tb = Math.floor(progress * 115);
      if (tb !== this.lastTickBucket && tb >= 0) {
        this.lastTickBucket = tb;
        this.playGiantClockTick(tb % 2 === 1, 0.85);
      }
    }

    if (this.kitchenGain) {
      this.kitchenGain.gain.setTargetAtTime(Math.max(0.0001, zone === 3 ? 0.036 * this.mix.ambience : 0.0001), now, 0.5);
    }
    if (this.engineGain && this.engineOsc) {
      this.engineGain.gain.setTargetAtTime(
        Math.max(0.0001, zone === 8 ? 0.068 * this.mix.ambience : zone === 7 ? 0.025 * this.mix.ambience : 0.0001),
        now,
        0.5
      );
      this.engineOsc.frequency.setTargetAtTime(zone === 8 ? 54 : 42, now, 0.6);
    }
    if (this.fluorGain) {
      this.fluorGain.gain.setTargetAtTime(
        Math.max(0.0001, zone === 11 ? 0.018 * this.mix.ambience : 0.0001),
        now,
        0.6
      );
    }

    const targetAmb =
      zone === 0 || zone === 9 || zone === 12
        ? 0.018
        : zone === 1 || zone === 2 || zone === 11
        ? 0.012
        : zone === 3
        ? 0.026
        : zone === 5 || zone === 10
        ? 0.145
        : zone === 7
        ? 0.135
        : 0.08;
    if (this.ambienceGain) this.ambienceGain.gain.setTargetAtTime(targetAmb * this.mix.ambience, now, 0.45);
    if (this.ambienceFilter) {
      this.ambienceFilter.frequency.setTargetAtTime(zone === 5 || zone === 7 || zone === 10 ? 480 : 190, now, 0.45);
    }
  }

  public stop(): void {
    this.active = false;
    if (this.ctx && this.masterGain) this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.22);
    if (this.ctx && this.kitchenGain) this.kitchenGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.2);
    if (this.ctx && this.engineGain) this.engineGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.22);
    if (this.ctx && this.fluorGain) this.fluorGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.22);
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
  }
}

export const soloLocoAudio = new SoloLocoScoreEngine();
