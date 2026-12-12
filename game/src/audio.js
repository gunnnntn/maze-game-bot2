// Procedural WebAudio sounds: bamboo knocks, lantern chime, gate swell.
// No audio files, no network; the context starts on the first gesture.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    return true;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, when, dur, type, gain, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(gain || 0.16, t0 + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(env).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  step() { this.tone(190 + Math.random() * 40, 0, 0.07, 'triangle', 0.045); }
  bump() { this.tone(96, 0, 0.12, 'sine', 0.14, 64); }
  click() { this.tone(660, 0, 0.06, 'triangle', 0.08); }
  lantern() {
    this.tone(659.25, 0, 0.3, 'triangle', 0.1);
    this.tone(880, 0, 0.35, 'sine', 0.16);
    this.tone(1318.5, 0.09, 0.45, 'sine', 0.14);
    this.tone(1760, 0.18, 0.55, 'sine', 0.1);
  }
  gateLocked() { this.tone(220, 0, 0.22, 'square', 0.05, 174); }
  gateOpen() {
    this.tone(523.25, 0, 0.5, 'triangle', 0.14);
    this.tone(659.25, 0.12, 0.5, 'triangle', 0.14);
    this.tone(783.99, 0.24, 0.8, 'triangle', 0.16);
  }
  win() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => this.tone(f, i * 0.13, 0.7, 'triangle', 0.15));
  }
}
