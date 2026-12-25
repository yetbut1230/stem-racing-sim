export type SoundKind =
  | 'click'
  | 'flip'
  | 'returnCard'
  | 'equip'
  | 'tick'
  | 'success'
  | 'fail'
  | 'beep'
  | 'go'
  | 'launch'
  | 'fanfare'
  | 'combo'
  | 'contract'
  | 'bondUp'
  | 'paint'
  | 'shutter';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        this.muted = window.localStorage.getItem('stem_sim_muted') === '1';
      }
    } catch {
      this.muted = false;
    }
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem('stem_sim_muted', this.muted ? '1' : '0');
      }
    } catch {
      // ignore storage errors
    }
    if (!this.muted) {
      this.play('click');
    }
    return this.muted;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.08,
    delay = 0
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(gainVal, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch {
      // ignore audio failures
    }
  }

  play(kind: SoundKind) {
    if (this.muted) return;
    switch (kind) {
      case 'click':
        this.tone(540, 0.05, 'triangle', 0.05);
        break;
      case 'flip':
        this.tone(420, 0.06, 'sine', 0.06);
        this.tone(660, 0.07, 'sine', 0.05, 0.04);
        break;
      case 'returnCard':
        this.tone(360, 0.055, 'triangle', 0.05);
        this.tone(250, 0.065, 'sine', 0.04, 0.032);
        break;
      case 'equip':
        this.tone(330, 0.08, 'square', 0.05);
        this.tone(523, 0.09, 'triangle', 0.07, 0.06);
        this.tone(784, 0.14, 'triangle', 0.08, 0.13);
        break;
      case 'tick':
        this.tone(740, 0.035, 'square', 0.035);
        break;
      case 'success':
        this.tone(523, 0.1, 'triangle', 0.08);
        this.tone(659, 0.1, 'triangle', 0.08, 0.08);
        this.tone(1046, 0.22, 'triangle', 0.09, 0.16);
        break;
      case 'fail':
        this.tone(240, 0.14, 'sawtooth', 0.07);
        this.tone(165, 0.24, 'sawtooth', 0.07, 0.12);
        break;
      case 'beep':
        this.tone(440, 0.11, 'sine', 0.07);
        break;
      case 'go':
        this.tone(880, 0.22, 'square', 0.08);
        break;
      case 'launch':
        this.tone(620, 0.12, 'sawtooth', 0.06);
        this.tone(280, 0.25, 'triangle', 0.07, 0.06);
        break;
      case 'fanfare':
        this.tone(523, 0.12, 'triangle', 0.08, 0);
        this.tone(659, 0.12, 'triangle', 0.08, 0.1);
        this.tone(784, 0.12, 'triangle', 0.08, 0.2);
        this.tone(1046, 0.34, 'triangle', 0.1, 0.32);
        break;
      case 'combo':
        this.tone(587, 0.09, 'triangle', 0.075, 0);
        this.tone(784, 0.1, 'triangle', 0.08, 0.07);
        this.tone(1175, 0.18, 'triangle', 0.085, 0.15);
        break;
      case 'contract':
        this.tone(392, 0.08, 'sine', 0.07, 0);
        this.tone(587, 0.09, 'triangle', 0.07, 0.07);
        this.tone(880, 0.16, 'triangle', 0.08, 0.14);
        break;
      case 'bondUp':
        this.tone(523, 0.1, 'sine', 0.07, 0);
        this.tone(659, 0.1, 'sine', 0.07, 0.08);
        this.tone(784, 0.11, 'sine', 0.075, 0.16);
        this.tone(988, 0.22, 'triangle', 0.08, 0.24);
        break;
      case 'paint':
        this.tone(680, 0.045, 'sine', 0.045, 0);
        this.tone(920, 0.055, 'triangle', 0.04, 0.03);
        break;
      case 'shutter':
        this.tone(1240, 0.03, 'square', 0.055, 0);
        this.tone(480, 0.045, 'triangle', 0.06, 0.035);
        break;
    }
  }
}

export const sound = new SoundEngine();
