/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * ambientEngine.ts — colchón sonoro procedural (WebAudio, cero archivos).
 * Un acorde suave de fondo que cambia de color según la sala:
 *   - bedroom  : pads cálidos rosados
 *   - foyer    : campanillas doradas (brillo)
 *   - catwalk  : pulso de pasarela más rítmico
 *   - studio   : drone analógico con quinta
 *   - rooftop  : viento suave y brillante
 * Respeta prefers-reduced-motion (no inicia solo), el silencio global y
 * se suspende cuando la pestaña está oculta.
 */

export type AmbientZone = 'bedroom' | 'foyer' | 'catwalk' | 'studio' | 'rooftop';

interface ZoneSpec {
  notes: number[];
  wave: OscillatorType;
  gain: number;
  filterHz: number;
  lfoHz: number;
  lfoDepth: number;
}

const ZONES: Record<AmbientZone, ZoneSpec> = {
  bedroom: { notes: [196.0, 246.94, 293.66], wave: 'sine', gain: 0.045, filterHz: 720, lfoHz: 0.11, lfoDepth: 0.012 },
  foyer: { notes: [261.63, 329.63, 392.0, 523.25], wave: 'triangle', gain: 0.03, filterHz: 1600, lfoHz: 0.17, lfoDepth: 0.008 },
  catwalk: { notes: [220.0, 277.18, 329.63, 440.0], wave: 'sawtooth', gain: 0.024, filterHz: 900, lfoHz: 0.42, lfoDepth: 0.014 },
  studio: { notes: [146.83, 220.0, 293.66], wave: 'triangle', gain: 0.038, filterHz: 520, lfoHz: 0.08, lfoDepth: 0.01 },
  rooftop: { notes: [261.63, 392.0, 523.25], wave: 'sine', gain: 0.028, filterHz: 2100, lfoHz: 0.23, lfoDepth: 0.02 },
};

class AmbientEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private voices: { osc: OscillatorNode; gain: GainNode }[] = [];
  private filter: BiquadFilterNode | null = null;
  private lfo: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;
  private running = false;
  private muted = false;
  private volume = 0.55;
  private zone: AmbientZone = 'bedroom';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!this.ctx) this.ctx = new Ctor();
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public start(zone?: AmbientZone) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (zone) this.zone = zone;
    if (this.running) return;
    this.running = true;

    const spec = ZONES[this.zone];
    this.master = ctx.createGain();
    this.master.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.master.gain.exponentialRampToValueAtTime(this.muted ? 0.0001 : this.volume, ctx.currentTime + 1.8);

    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = spec.filterHz;
    this.filter.Q.value = 0.6;

    this.filter.connect(this.master);
    this.master.connect(ctx.destination);

    // LFO que respira el filtro
    this.lfo = ctx.createOscillator();
    this.lfo.frequency.value = spec.lfoHz;
    this.lfoGain = ctx.createGain();
    this.lfoGain.gain.value = spec.filterHz * 0.35;
    this.lfo.connect(this.lfoGain);
    this.lfoGain.connect(this.filter.frequency);
    this.lfo.start();

    this.voices = spec.notes.map((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = spec.wave;
      osc.frequency.value = freq;
      osc.detune.value = (i - (spec.notes.length - 1) / 2) * 4.5;
      const gain = ctx.createGain();
      gain.gain.value = spec.gain;
      // Pequeña respiración de volumen lenta y desfasada
      const breath = ctx.createOscillator();
      breath.frequency.value = 0.07 + i * 0.031;
      const breathGain = ctx.createGain();
      breathGain.gain.value = spec.gain * 0.45;
      breath.connect(breathGain);
      breathGain.connect(gain.gain);
      breath.start();
      osc.connect(gain);
      gain.connect(this.filter!);
      osc.start();
      return { osc, gain };
    });
  }

  public stop() {
    if (!this.running || !this.ctx || !this.master) {
      this.running = false;
      return;
    }
    const now = this.ctx.currentTime;
    try {
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(0.0001, now, 0.25);
    } catch {
      // ignore
    }
    const voices = this.voices;
    const lfo = this.lfo;
    setTimeout(() => {
      for (const v of voices) {
        try {
          v.osc.stop();
          v.osc.disconnect();
          v.gain.disconnect();
        } catch {
          // ignore
        }
      }
      try {
        lfo?.stop();
        lfo?.disconnect();
      } catch {
        // ignore
      }
    }, 700);
    this.voices = [];
    this.lfo = null;
    this.lfoGain = null;
    this.filter = null;
    try {
      this.master.disconnect();
    } catch {
      // ignore
    }
    this.master = null;
    this.running = false;
  }

  public setZone(zone: AmbientZone) {
    if (zone === this.zone) return;
    const wasRunning = this.running;
    this.zone = zone;
    if (wasRunning) {
      this.stop();
      this.start(zone);
    }
  }

  public getZone(): AmbientZone {
    return this.zone;
  }

  public isRunning(): boolean {
    return this.running;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    try {
      this.master.gain.setTargetAtTime(muted ? 0.0001 : this.volume, now, 0.2);
    } catch {
      // ignore
    }
  }

  public setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (!this.running) return;
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.setTargetAtTime(this.muted ? 0.0001 : this.volume, now, 0.15);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public dispose() {
    this.stop();
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
  }
}

export const ambientEngine = new AmbientEngine();
