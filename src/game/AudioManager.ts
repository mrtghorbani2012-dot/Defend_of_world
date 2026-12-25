import { RegionId } from './data/types';

/**
 * Self-contained Web Audio synthesizer producing retro-warm SFX and gentle
 * per-region background ambient loops without any external audio assets.
 */
class AudioManagerImpl {
  private ctx: AudioContext | null = null;
  private muted = false;
  private sfxVolume = 0.45;
  private musicVolume = 0.16;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private currentRegion: RegionId = 'residential';

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopMusic();
    } else {
      this.startMusic(this.currentRegion);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolumes(sfx: number, music: number) {
    this.sfxVolume = Math.max(0, Math.min(1, sfx));
    this.musicVolume = Math.max(0, Math.min(1, music));
  }

  public getVolumes() {
    return { sfx: this.sfxVolume, music: this.musicVolume };
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volMultiplier = 1,
    freqEnd?: number,
    delay = 0,
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    const peak = Math.max(0.001, this.sfxVolume * volMultiplier * 0.28);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playFootstep(surface: 'soft' | 'stone' | 'metal' = 'soft') {
    const base = surface === 'metal' ? 190 : surface === 'stone' ? 145 : 105;
    const jitter = (Math.random() - 0.5) * 18;
    this.playTone(base + jitter, 0.055, 'triangle', 0.25, 55);
  }

  public playCoin() {
    this.playTone(784, 0.09, 'square', 0.28, 987);
    this.playTone(1046, 0.16, 'square', 0.26, 1318, 0.07);
  }

  public playPickup() {
    this.playTone(523, 0.09, 'triangle', 0.45);
    this.playTone(659, 0.12, 'triangle', 0.45, undefined, 0.06);
  }

  public playDoorOpen() {
    this.playTone(210, 0.16, 'sawtooth', 0.24, 140);
    this.playTone(320, 0.18, 'triangle', 0.3, 420, 0.09);
  }

  public playGateOpen() {
    this.playTone(165, 0.24, 'sawtooth', 0.25, 110);
    this.playTone(261, 0.18, 'triangle', 0.35, undefined, 0.14);
    this.playTone(329, 0.22, 'triangle', 0.35, undefined, 0.25);
    this.playTone(392, 0.35, 'triangle', 0.4, undefined, 0.36);
  }

  public playQuestComplete() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => {
      this.playTone(n, 0.18, 'triangle', 0.42, undefined, i * 0.09);
    });
  }

  public playCorrect() {
    this.playTone(587, 0.11, 'triangle', 0.4);
    this.playTone(880, 0.22, 'triangle', 0.42, undefined, 0.09);
  }

  public playWrong() {
    this.playTone(220, 0.16, 'sawtooth', 0.25, 165);
  }

  public playHurt() {
    this.playTone(160, 0.22, 'sawtooth', 0.4, 65);
  }

  public playDecoy() {
    this.playTone(1175, 0.14, 'sine', 0.4);
    this.playTone(1480, 0.22, 'sine', 0.32, undefined, 0.1);
    this.playTone(1175, 0.24, 'sine', 0.26, undefined, 0.22);
  }

  public playUI() {
    this.playTone(460, 0.045, 'triangle', 0.22);
  }

  public startMusic(regionId: RegionId) {
    this.currentRegion = regionId;
    this.stopMusic();
    if (this.muted) return;

    // Gentle region-specific melodic motifs
    const motifs: Record<RegionId, { scale: number[]; tempoMs: number; wave: OscillatorType }> = {
      residential: {
        // Warm nostalgic pastoral pentatonic
        scale: [261.6, 329.6, 392.0, 440.0, 392.0, 329.6, 293.7, 392.0],
        tempoMs: 560,
        wave: 'sine',
      },
      industrial: {
        // Subdued rhythmic mechanical motif
        scale: [196.0, 233.1, 220.0, 174.6, 196.0, 261.6, 233.1, 164.8],
        tempoMs: 620,
        wave: 'triangle',
      },
      medical: {
        // Calm mysterious contemplative chords
        scale: [293.7, 349.2, 440.0, 392.0, 329.6, 293.7, 261.6, 349.2],
        tempoMs: 680,
        wave: 'sine',
      },
    };

    const m = motifs[regionId];
    this.musicStep = 0;

    this.musicTimer = window.setInterval(() => {
      if (this.muted || this.musicVolume <= 0.01) return;
      if (!this.ctx || this.ctx.state !== 'running') return;
      const freq = m.scale[this.musicStep % m.scale.length];
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = m.wave;
      osc.frequency.setValueAtTime(freq, now);
      const peak = this.musicVolume * 0.14;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (m.tempoMs / 1000) * 0.92);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + m.tempoMs / 1000);
      this.musicStep++;
    }, m.tempoMs);
  }

  public stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const AudioManager = new AudioManagerImpl();
