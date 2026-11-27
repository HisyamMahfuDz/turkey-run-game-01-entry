// Gobble Dash — synthesized sound effects, no audio files.
// One job: every bleep and gobble the game makes, via WebAudio only.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.enabled = false;
  }

  unlock() {
    if (this.enabled) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.enabled = true;
    } catch {
      this.enabled = false;
    }
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.enabled || this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  jump() {
    this.tone(280, 0.16, 'square', 0.06, 620);
  }

  corn() {
    this.tone(880, 0.07, 'sine', 0.09);
    setTimeout(() => this.tone(1320, 0.09, 'sine', 0.08), 55);
  }

  stumble() {
    this.tone(220, 0.25, 'sawtooth', 0.1, 90);
  }

  spotted() {
    this.tone(1400, 0.09, 'square', 0.07);
    setTimeout(() => this.tone(1400, 0.09, 'square', 0.07), 120);
  }

  gobble() {
    // A three-note gobble: low blurt, blurt, blurt.
    [0, 130, 260].forEach((d, i) => {
      setTimeout(() => this.tone(180 - i * 20, 0.11, 'sawtooth', 0.09, 120), d);
    });
  }

  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.22, 'triangle', 0.1), i * 110);
    });
  }

  caught() {
    [400, 300, 200, 120].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.2, 'sawtooth', 0.09), i * 130);
    });
  }
}
