// audio.js — every sound in Ashen Vale is synthesised with WebAudio, so the
// game ships no audio files and loads nothing over the network.
export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    master: null,
    ensure() {
      if (!this.ctx) {
        try {
          this.ctx = new (window.AudioContext || window.webkitAudioContext)();
          this.master = this.ctx.createGain();
          this.master.gain.value = 0.35;
          this.master.connect(this.ctx.destination);
        } catch {
          this.ctx = null;
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    tone(freq, dur, type, vol, slideTo) {
      const ctx = this.ensure();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(vol || 0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur);
    },
    noise(dur, vol, low) {
      const ctx = this.ensure();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = low || 1200;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol || 0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      src.start(t);
    },
    chop() { this.noise(0.08, 0.25, 900); this.tone(180, 0.07, 'triangle', 0.15, 90); },
    hit() { this.tone(320, 0.1, 'square', 0.18, 140); this.noise(0.06, 0.12, 2000); },
    whoosh() { this.noise(0.14, 0.08, 3000); },
    swing() { this.noise(0.1, 0.06, 4000); },
    hurt() { this.tone(220, 0.25, 'sawtooth', 0.2, 70); },
    bite() { this.noise(0.15, 0.25, 700); },
    eat() { this.tone(520, 0.08, 'sine', 0.15, 700); this.tone(660, 0.1, 'sine', 0.12, 800); },
    craft() { this.tone(440, 0.1, 'triangle', 0.18); setTimeout(() => this.tone(660, 0.14, 'triangle', 0.18), 90); },
    feed() { this.noise(0.25, 0.1, 500); this.tone(300, 0.2, 'sine', 0.08, 500); },
    kill() { this.tone(392, 0.12, 'triangle', 0.18, 523); setTimeout(() => this.tone(523, 0.18, 'triangle', 0.15), 100); },
    growl() { this.tone(90, 0.7, 'sawtooth', 0.12, 55); },
    howl() {
      this.tone(620, 0.9, 'sine', 0.1, 880);
      setTimeout(() => this.tone(880, 0.7, 'sine', 0.08, 620), 500);
    },
    spit() { this.tone(900, 0.12, 'sine', 0.08, 300); },
    snare() { this.tone(180, 0.08, 'square', 0.2, 90); this.noise(0.1, 0.15, 1500); },
    objective() { this.tone(523, 0.12, 'triangle', 0.15); setTimeout(() => this.tone(784, 0.2, 'triangle', 0.15), 110); },
    dawn() { this.tone(392, 0.3, 'sine', 0.12, 587); setTimeout(() => this.tone(587, 0.4, 'sine', 0.1), 200); },
    sleep() { this.tone(330, 0.5, 'sine', 0.1, 220); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'triangle', 0.16), i * 140)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.35, 'triangle', 0.14), i * 160)); },
    click() { this.tone(700, 0.05, 'square', 0.08); },
  };
  return audio;
}
