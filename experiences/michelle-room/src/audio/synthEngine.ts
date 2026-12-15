import type { StudioStemKey } from '../types/queenhouse';

export type SynthTrackId = 'im-the-queen' | 'la-gata-coqueta';

export interface StudioStemsState {
  drums: boolean;
  bass: boolean;
  lead: boolean;
  pad: boolean;
}

class QueenSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;
  private timerId: number | null = null;
  private step = 0;
  private isPlaying = false;
  private isMuted = false;
  private volume = 0.55;
  private musicVolume = 0.8;
  private meowVolume = 0.8;
  private sparkleVolume = 0.8;
  private currentTrack: SynthTrackId = 'la-gata-coqueta';
  private startTimestamp = 0;
  private bpmOverride: number | null = null;
  private stems: StudioStemsState = {
    drums: true,
    bass: true,
    lead: true,
    pad: true,
  };

  private musicGain: GainNode | null = null;
  private sfxMeowGain: GainNode | null = null;
  private sfxSparkleGain: GainNode | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.volume;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolume;

      this.sfxMeowGain = this.ctx.createGain();
      this.sfxMeowGain.gain.value = this.meowVolume;

      this.sfxSparkleGain = this.ctx.createGain();
      this.sfxSparkleGain.gain.value = this.sparkleVolume;

      this.musicGain.connect(this.masterGain);
      this.sfxMeowGain.connect(this.masterGain);
      this.sfxSparkleGain.connect(this.masterGain);

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.freqData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public setMusicVolume(v: number) {
    this.musicVolume = Math.max(0, Math.min(1, v));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicVolume, this.ctx.currentTime, 0.03);
    }
  }

  public getMeowVolume(): number {
    return this.meowVolume;
  }

  public setMeowVolume(v: number) {
    this.meowVolume = Math.max(0, Math.min(1, v));
    if (this.sfxMeowGain && this.ctx) {
      this.sfxMeowGain.gain.setTargetAtTime(this.meowVolume, this.ctx.currentTime, 0.03);
    }
  }

  public getSparkleVolume(): number {
    return this.sparkleVolume;
  }

  public setSparkleVolume(v: number) {
    this.sparkleVolume = Math.max(0, Math.min(1, v));
    if (this.sfxSparkleGain && this.ctx) {
      this.sfxSparkleGain.gain.setTargetAtTime(this.sparkleVolume, this.ctx.currentTime, 0.03);
    }
  }

  public getDefaultBpm(trackId: SynthTrackId = this.currentTrack): number {
    return trackId === 'im-the-queen' ? 124 : 118;
  }

  public getActiveBpm(): number {
    return this.bpmOverride ?? this.getDefaultBpm(this.currentTrack);
  }

  public setBpmOverride(bpm: number | null) {
    this.bpmOverride = bpm ? Math.max(96, Math.min(142, Math.round(bpm))) : null;
    if (this.isPlaying) {
      this.restartScheduler();
    }
  }

  public setStemEnabled(stem: StudioStemKey, enabled: boolean) {
    this.stems = { ...this.stems, [stem]: enabled };
  }

  public getStems(): StudioStemsState {
    return { ...this.stems };
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  private restartScheduler() {
    this.stopLoopOnly();
    if (!this.ctx) return;
    const bpm = this.getActiveBpm();
    const stepMs = (60 / bpm / 2) * 1000;
    this.timerId = window.setInterval(() => {
      if (this.isPlaying) {
        this.triggerStep();
      }
    }, stepMs);
  }

  public startTrack(trackId: SynthTrackId) {
    const changedTrack = this.currentTrack !== trackId;
    this.currentTrack = trackId;
    if (changedTrack) {
      this.bpmOverride = null;
    }
    const ctx = this.ensureContext();
    this.stopLoopOnly();
    this.isPlaying = true;
    this.step = 0;
    this.startTimestamp = performance.now();

    if (!ctx) return;
    this.triggerStep();
    this.restartScheduler();
  }

  public stopTrack() {
    this.isPlaying = false;
    this.stopLoopOnly();
  }

  private stopLoopOnly() {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private triggerStep() {
    if (!this.ctx || !this.masterGain || this.isMuted) {
      this.step = (this.step + 1) % 16;
      return;
    }
    const now = this.ctx.currentTime;
    const s = this.step % 16;

    if (this.currentTrack === 'im-the-queen') {
      const bassNotes = [130.81, 130.81, 155.56, 155.56, 207.65, 207.65, 196.0, 196.0];
      const leadNotes = [523.25, 622.25, 783.99, 622.25, 830.61, 783.99, 622.25, 587.33];
      const padChords = [
        [261.63, 311.13, 392.0],
        [311.13, 392.0, 466.16],
        [207.65, 261.63, 311.13],
        [196.0, 246.94, 293.66],
      ];

      if (this.stems.drums && s % 2 === 0) {
        this.playKick(now);
      }
      if (this.stems.drums && s % 4 === 2) {
        this.playSparkleHat(now, 0.08);
      }
      if (this.stems.bass && s % 2 === 0) {
        this.playTone(bassNotes[(s / 2) % bassNotes.length], 'sawtooth', now, 0.19, 0.14, 480);
      }
      if (this.stems.lead && s % 2 === 1) {
        this.playTone(leadNotes[Math.floor(s / 2) % leadNotes.length], 'triangle', now, 0.22, 0.11, 2400);
      }
      if (this.stems.pad && s % 4 === 0) {
        const chord = padChords[Math.floor(s / 4) % padChords.length];
        chord.forEach((f) => this.playTone(f, 'sine', now, 0.45, 0.042, 1600));
      }
    } else {
      const bassNotes = [92.5, 92.5, 110.0, 110.0, 146.83, 146.83, 138.59, 138.59];
      const pluckNotes = [369.99, 440.0, 554.37, 493.88, 587.33, 554.37, 440.0, 415.3];
      const padChords = [
        [185.0, 220.0, 277.18],
        [220.0, 277.18, 329.63],
        [146.83, 185.0, 220.0],
        [138.59, 164.81, 207.65],
      ];

      if (this.stems.drums && (s === 0 || s === 3 || s === 6 || s === 8 || s === 11 || s === 14)) {
        this.playKick(now, 0.14);
      }
      if (this.stems.drums && (s === 4 || s === 12)) {
        this.playSparkleHat(now, 0.06);
      }
      if (this.stems.bass && s % 2 === 0) {
        this.playTone(bassNotes[(s / 2) % bassNotes.length], 'triangle', now, 0.22, 0.16, 420);
      }
      if (this.stems.lead && (s % 2 === 1 || s === 0)) {
        this.playTone(pluckNotes[s % pluckNotes.length], 'sine', now, 0.16, 0.09, 2800);
      }
      if (this.stems.pad && s % 4 === 0) {
        const chord = padChords[Math.floor(s / 4) % padChords.length];
        chord.forEach((f) => this.playTone(f, 'triangle', now, 0.42, 0.036, 1400));
      }
    }

    this.step = (this.step + 1) % 16;
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    time: number,
    dur: number,
    gainPeak: number,
    cutoff: number,
    isSfx = false
  ) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(gainPeak, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    const targetGain = isSfx
      ? (this.sfxSparkleGain ?? this.masterGain)
      : (this.musicGain ?? this.masterGain);
    if (!targetGain) return;
    gain.connect(targetGain);

    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playKick(time: number, level = 0.2) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);

    osc.connect(gain);
    gain.connect(this.musicGain ?? this.masterGain);
    osc.start(time);
    osc.stop(time + 0.15);
  }

  private playSparkleHat(time: number, level = 0.07) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(6200, time);
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
    osc.connect(gain);
    gain.connect(this.musicGain ?? this.masterGain);
    osc.start(time);
    osc.stop(time + 0.06);
  }

  public playClick() {
    const ctx = this.ensureContext();
    if (!ctx || this.isMuted) return;
    this.playTone(880, 'sine', ctx.currentTime, 0.07, 0.08, 3200, true);
  }

  public playSparkle() {
    const ctx = this.ensureContext();
    if (!ctx || this.isMuted) return;
    const t = ctx.currentTime;
    [784, 988, 1175, 1568].forEach((freq, i) => {
      this.playTone(freq, 'sine', t + i * 0.045, 0.18, 0.06, 4000, true);
    });
  }

  public playMeow() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.isMuted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(540, t);
    osc.frequency.exponentialRampToValueAtTime(840, t + 0.12);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.34);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.14, t + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);

    osc.connect(gain);
    const meowTarget = this.sfxMeowGain ?? this.masterGain;
    if (!meowTarget) return;
    gain.connect(meowTarget);
    osc.start(t);
    osc.stop(t + 0.38);
  }

  public playBark() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.isMuted) return;
    const t = ctx.currentTime;
    [0, 0.14].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const base = idx === 0 ? 520 : 620;
      osc.frequency.setValueAtTime(base, t + offset);
      osc.frequency.exponentialRampToValueAtTime(base * 1.45, t + offset + 0.04);
      osc.frequency.exponentialRampToValueAtTime(340, t + offset + 0.11);

      gain.gain.setValueAtTime(0.001, t + offset);
      gain.gain.exponentialRampToValueAtTime(0.14, t + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.12);

      osc.connect(gain);
      const meowTarget = this.sfxMeowGain ?? this.masterGain;
    if (!meowTarget) return;
    gain.connect(meowTarget);
      osc.start(t + offset);
      osc.stop(t + offset + 0.13);
    });
  }

  public playPerfumeChiff() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.isMuted) return;
    const t = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.24);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(4200, t);
    filter.Q.setValueAtTime(1.8, t);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(t);
  }

  public guide(hz:number){
    const ctx=this.ensureContext();
    if(ctx&&!this.isMuted)this.playTone(hz,'sine',ctx.currentTime,.65,.14,2200);
  }
  public playVocalChop() {
    const ctx = this.ensureContext();
    if (!ctx || this.isMuted) return;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((f, i) => {
      this.playTone(f, 'sawtooth', t + i * 0.055, 0.22, 0.06, 1850);
    });
  }

  public playShutter() {
    const ctx = this.ensureContext();
    if (!ctx || this.isMuted) return;
    const t = ctx.currentTime;
    this.playSparkleHat(t, 0.14);
    this.playSparkleHat(t + 0.06, 0.11);
  }

  public playFanfare() {
    const ctx = this.ensureContext();
    if (!ctx || this.isMuted) return;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this.playTone(freq, 'triangle', t + i * 0.11, 0.45, 0.12, 3600);
    });
  }

  public getSpectrumBars(count = 16): number[] {
    if (!this.isPlaying) {
      return Array.from({ length: count }, (_, i) => 0.08 + Math.abs(Math.sin(i * 0.7)) * 0.08);
    }
    if (this.analyser && this.freqData && !this.isMuted) {
      this.analyser.getByteFrequencyData(this.freqData);
      const sum = this.freqData.reduce((acc, v) => acc + v, 0);
      if (sum > 8) {
        return Array.from({ length: count }, (_, i) => {
          const bin = Math.min(this.freqData!.length - 1, Math.floor((i / count) * 16));
          return Math.max(0.12, Math.min(1, this.freqData![bin] / 210));
        });
      }
    }
    const elapsed = (performance.now() - this.startTimestamp) * 0.001;
    const bpm = this.getActiveBpm();
    const beat = (elapsed * bpm) / 60;
    return Array.from({ length: count }, (_, i) => {
      const wave = Math.abs(Math.sin(beat * Math.PI * (0.65 + (i % 4) * 0.3) + i * 0.5));
      return 0.2 + wave * 0.75;
    });
  }

  public getEnergyBands(): { bass: number; mid: number; high: number } {
    if (!this.isPlaying) {
      return { bass: 0, mid: 0, high: 0 };
    }
    if (this.analyser && this.freqData && !this.isMuted) {
      this.analyser.getByteFrequencyData(this.freqData);
      const len = this.freqData.length;
      if (len >= 12) {
        const bass = (this.freqData[0] + this.freqData[1] + this.freqData[2]) / (3 * 255);
        const mid = (this.freqData[4] + this.freqData[5] + this.freqData[6]) / (3 * 255);
        const high = (this.freqData[9] + this.freqData[10] + this.freqData[11]) / (3 * 255);
        if (bass + mid + high > 0.02) {
          return { bass, mid, high };
        }
      }
    }
    const elapsed = (performance.now() - this.startTimestamp) * 0.001;
    const bpm = this.getActiveBpm();
    const beat = (elapsed * bpm) / 60;
    const pulse = Math.pow(Math.max(0, Math.sin(beat * Math.PI)), 2);
    return {
      bass: 0.3 + pulse * 0.65,
      mid: 0.25 + Math.abs(Math.cos(beat * Math.PI * 0.5)) * 0.5,
      high: 0.2 + Math.abs(Math.sin(beat * Math.PI * 2)) * 0.5,
    };
  }
}

export const synthEngine = new QueenSynthEngine();
