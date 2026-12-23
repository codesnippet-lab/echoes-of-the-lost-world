import { saveManager } from './SaveManager';

type MusicTrack = 'menu' | 'world1' | 'world2' | 'world3' | 'boss' | 'none';

interface NoteStep {
  freq: number;
  dur: number;
  type: OscillatorType;
  vol: number;
}

const MUSIC_PATTERNS: Record<Exclude<MusicTrack, 'none'>, { tempoMs: number; melody: NoteStep[]; bass: number[] }> = {
  menu: {
    tempoMs: 420,
    melody: [
      { freq: 392.0, dur: 0.7, type: 'triangle', vol: 0.14 },
      { freq: 493.88, dur: 0.7, type: 'triangle', vol: 0.12 },
      { freq: 587.33, dur: 0.9, type: 'sine', vol: 0.14 },
      { freq: 0, dur: 0.3, type: 'sine', vol: 0 },
      { freq: 523.25, dur: 0.7, type: 'triangle', vol: 0.12 },
      { freq: 493.88, dur: 0.7, type: 'triangle', vol: 0.12 },
      { freq: 440.0, dur: 1.0, type: 'sine', vol: 0.14 },
      { freq: 0, dur: 0.4, type: 'sine', vol: 0 },
    ],
    bass: [196.0, 196.0, 146.83, 146.83, 164.81, 164.81, 130.81, 146.83],
  },
  world1: {
    tempoMs: 310,
    melody: [
      { freq: 329.63, dur: 0.25, type: 'triangle', vol: 0.13 },
      { freq: 392.0, dur: 0.25, type: 'triangle', vol: 0.13 },
      { freq: 493.88, dur: 0.32, type: 'triangle', vol: 0.15 },
      { freq: 440.0, dur: 0.22, type: 'triangle', vol: 0.12 },
      { freq: 392.0, dur: 0.28, type: 'triangle', vol: 0.13 },
      { freq: 329.63, dur: 0.35, type: 'sine', vol: 0.13 },
      { freq: 293.66, dur: 0.24, type: 'triangle', vol: 0.12 },
      { freq: 392.0, dur: 0.38, type: 'sine', vol: 0.14 },
    ],
    bass: [164.81, 164.81, 196.0, 196.0, 130.81, 130.81, 146.83, 196.0],
  },
  world2: {
    tempoMs: 340,
    melody: [
      { freq: 523.25, dur: 0.35, type: 'sine', vol: 0.14 },
      { freq: 659.25, dur: 0.28, type: 'sine', vol: 0.12 },
      { freq: 587.33, dur: 0.35, type: 'triangle', vol: 0.11 },
      { freq: 493.88, dur: 0.3, type: 'sine', vol: 0.12 },
      { freq: 440.0, dur: 0.4, type: 'sine', vol: 0.14 },
      { freq: 0, dur: 0.2, type: 'sine', vol: 0 },
      { freq: 523.25, dur: 0.28, type: 'triangle', vol: 0.12 },
      { freq: 392.0, dur: 0.45, type: 'sine', vol: 0.13 },
    ],
    bass: [220.0, 220.0, 174.61, 174.61, 196.0, 196.0, 164.81, 164.81],
  },
  world3: {
    tempoMs: 280,
    melody: [
      { freq: 293.66, dur: 0.22, type: 'square', vol: 0.05 },
      { freq: 349.23, dur: 0.22, type: 'triangle', vol: 0.14 },
      { freq: 440.0, dur: 0.26, type: 'triangle', vol: 0.15 },
      { freq: 415.3, dur: 0.2, type: 'triangle', vol: 0.12 },
      { freq: 349.23, dur: 0.24, type: 'triangle', vol: 0.13 },
      { freq: 293.66, dur: 0.3, type: 'square', vol: 0.05 },
      { freq: 261.63, dur: 0.25, type: 'triangle', vol: 0.13 },
      { freq: 329.63, dur: 0.32, type: 'triangle', vol: 0.14 },
    ],
    bass: [146.83, 146.83, 116.54, 116.54, 130.81, 130.81, 110.0, 130.81],
  },
  boss: {
    tempoMs: 185,
    melody: [
      { freq: 220.0, dur: 0.14, type: 'sawtooth', vol: 0.07 },
      { freq: 261.63, dur: 0.14, type: 'sawtooth', vol: 0.07 },
      { freq: 329.63, dur: 0.16, type: 'sawtooth', vol: 0.08 },
      { freq: 311.13, dur: 0.14, type: 'square', vol: 0.06 },
      { freq: 261.63, dur: 0.14, type: 'sawtooth', vol: 0.07 },
      { freq: 220.0, dur: 0.14, type: 'sawtooth', vol: 0.07 },
      { freq: 196.0, dur: 0.16, type: 'sawtooth', vol: 0.08 },
      { freq: 246.94, dur: 0.16, type: 'square', vol: 0.06 },
    ],
    bass: [110.0, 110.0, 130.81, 130.81, 98.0, 98.0, 82.41, 110.0],
  },
};

export class AudioManager {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private currentTrack: MusicTrack = 'none';
  private stepTimer: number | null = null;
  private stepIndex = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Autoplay restriction — will resume on next user gesture
      });
    }
    return this.ctx;
  }

  unlock(): void {
    this.ensureContext();
  }

  applyVolumes(): void {
    const { muted, musicVolume, sfxVolume } = saveManager.getData().settings;
    const now = this.ctx?.currentTime ?? 0;
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(muted ? 0 : musicVolume * 0.45, now, 0.04);
    }
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(muted ? 0 : sfxVolume * 0.65, now, 0.02);
    }
  }

  playMusic(track: MusicTrack): void {
    if (this.currentTrack === track && this.stepTimer !== null) return;
    this.stopMusic();
    this.currentTrack = track;
    if (track === 'none') return;

    const pattern = MUSIC_PATTERNS[track];
    this.stepIndex = 0;

    const tick = () => {
      const ctx = this.ensureContext();
      if (!ctx || !this.musicGain || saveManager.getData().settings.muted) return;
      if (ctx.state !== 'running') return;

      const idx = this.stepIndex % pattern.melody.length;
      const step = pattern.melody[idx];
      const bassFreq = pattern.bass[idx];
      const now = ctx.currentTime;

      if (step.freq > 0) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = step.type;
        osc.frequency.setValueAtTime(step.freq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(step.vol, now + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, now + step.dur);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + step.dur + 0.04);
      }

      if (bassFreq > 0) {
        const bOsc = ctx.createOscillator();
        const bGain = ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bassFreq, now);
        bGain.gain.setValueAtTime(0.0001, now);
        bGain.gain.exponentialRampToValueAtTime(0.11, now + 0.03);
        bGain.gain.exponentialRampToValueAtTime(0.0001, now + pattern.tempoMs / 1000);
        bOsc.connect(bGain);
        bGain.connect(this.musicGain);
        bOsc.start(now);
        bOsc.stop(now + pattern.tempoMs / 1000 + 0.04);
      }

      this.stepIndex++;
    };

    tick();
    this.stepTimer = window.setInterval(tick, pattern.tempoMs);
  }

  stopMusic(): void {
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    this.currentTrack = 'none';
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.25,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || saveManager.getData().settings.muted) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  playJump(isDouble = false): void {
    if (isDouble) {
      this.tone(360, 680, 0.14, 'triangle', 0.24);
      this.tone(520, 880, 0.1, 'sine', 0.14, 0.04);
    } else {
      this.tone(240, 490, 0.13, 'triangle', 0.26);
    }
  }

  playCoin(): void {
    this.tone(987, 1318, 0.09, 'sine', 0.2);
    this.tone(1318, 1568, 0.11, 'sine', 0.16, 0.055);
  }

  playCrystal(): void {
    this.tone(587, 880, 0.14, 'triangle', 0.26);
    this.tone(880, 1175, 0.18, 'sine', 0.22, 0.07);
    this.tone(1175, 1568, 0.24, 'sine', 0.16, 0.14);
  }

  playHealth(): void {
    this.tone(440, 554, 0.12, 'sine', 0.22);
    this.tone(554, 659, 0.12, 'sine', 0.22, 0.08);
    this.tone(659, 880, 0.2, 'triangle', 0.22, 0.16);
  }

  playPowerUp(): void {
    const notes = [440, 554, 659, 880, 1108];
    notes.forEach((n, i) => {
      this.tone(n, n * 1.05, 0.13, 'triangle', 0.19, i * 0.055);
    });
  }

  playStomp(): void {
    this.tone(260, 95, 0.14, 'square', 0.18);
    this.tone(520, 260, 0.12, 'triangle', 0.2, 0.03);
  }

  playHurt(): void {
    this.tone(210, 72, 0.24, 'sawtooth', 0.26);
    this.tone(140, 55, 0.2, 'square', 0.15, 0.05);
  }

  playCheckpoint(): void {
    this.tone(523, 659, 0.15, 'triangle', 0.24);
    this.tone(659, 784, 0.15, 'triangle', 0.24, 0.09);
    this.tone(784, 1046, 0.28, 'sine', 0.22, 0.18);
  }

  playBossTelegraph(): void {
    this.tone(150, 280, 0.25, 'sawtooth', 0.15);
  }

  playBossSlam(): void {
    this.tone(130, 42, 0.35, 'sawtooth', 0.3);
    this.tone(90, 35, 0.3, 'square', 0.2, 0.03);
  }

  playBossHit(): void {
    this.tone(320, 120, 0.16, 'square', 0.22);
    this.tone(640, 240, 0.18, 'sawtooth', 0.18, 0.04);
  }

  playHiddenArea(): void {
    const notes = [523, 659, 784, 987, 1318];
    notes.forEach((n, i) => {
      this.tone(n, n, 0.2, 'sine', 0.2, i * 0.07);
    });
  }

  playMenuClick(): void {
    this.tone(660, 880, 0.06, 'sine', 0.14);
  }

  playLevelComplete(): void {
    const notes = [392, 523, 659, 784, 1046];
    notes.forEach((n, i) => {
      this.tone(n, n, 0.24, 'triangle', 0.24, i * 0.09);
    });
  }

  playVictory(): void {
    const notes = [523, 659, 784, 659, 1046, 1318];
    const times = [0, 0.12, 0.24, 0.36, 0.48, 0.65];
    notes.forEach((n, i) => {
      this.tone(n, n * 1.01, i === notes.length - 1 ? 0.55 : 0.2, 'triangle', 0.26, times[i]);
    });
  }

  playGameOver(): void {
    const notes = [392, 349, 329, 261];
    notes.forEach((n, i) => {
      this.tone(n, n * 0.96, 0.28, 'triangle', 0.24, i * 0.16);
    });
  }
}

export const audioManager = new AudioManager();
