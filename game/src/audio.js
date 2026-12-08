// All sound in Tarkam Cup is synthesised with WebAudio — no audio files,
// no network. A short thump for kicks, a two-tone whistle, and a filtered
// noise swell for the crowd's roar on a goal.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
  }

  // A short oscillator blip at `freq` Hz, `dur` seconds, shaped by a gain
  // envelope so it never clicks.
  blip(freq, dur, type, gain) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  kick() {
    this.blip(140, 0.09, 'sine', 0.5);
    this.blip(70, 0.12, 'triangle', 0.35);
  }

  click() {
    this.blip(880, 0.05, 'square', 0.12);
  }

  whistle() {
    this.blip(2350, 0.28, 'square', 0.14);
    setTimeout(() => this.blip(2350, 0.28, 'square', 0.14), 320);
  }

  whistleLong() {
    this.blip(2350, 0.9, 'square', 0.14);
    setTimeout(() => this.blip(2350, 0.4, 'square', 0.14), 950);
    setTimeout(() => this.blip(2350, 0.9, 'square', 0.14), 1400);
  }

  // The crowd: two seconds of shaped white noise, loud at first, fading.
  cheer() {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const dur = 2.2;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.5, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start();
    this.blip(520, 0.5, 'sine', 0.1);
    this.blip(660, 0.5, 'sine', 0.08);
  }
}
