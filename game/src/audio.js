// audio.js — synthesised sound effects through WebAudio. No audio files,
// nothing over the network; every sound is a short oscillator/noise burst.
export function createAudio() {
  return { ctx: null, muted: false };
}

function ensure(audio) {
  if (!audio.ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      audio.ctx = new AC();
    } catch {
      audio.ctx = null;
    }
  }
  if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
  return audio.ctx;
}

function blip(audio, freq, dur, type, vol, slideTo) {
  if (audio.muted) return;
  const ctx = ensure(audio);
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  gain.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

function noise(audio, dur, vol, lowpass) {
  if (audio.muted) return;
  const ctx = ensure(audio);
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol || 0.1, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  if (lowpass) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    src.connect(filter);
    filter.connect(gain);
  } else {
    src.connect(gain);
  }
  gain.connect(ctx.destination);
  src.start();
}

export const sfx = {
  ensure(audio) { ensure(audio); },
  click(audio) { blip(audio, 660, 0.06, 'square', 0.06); },
  chop(audio) { noise(audio, 0.08, 0.16, 900); blip(audio, 180, 0.07, 'triangle', 0.1, 90); },
  pickup(audio) { blip(audio, 520, 0.09, 'sine', 0.1, 880); },
  craft(audio) { blip(audio, 330, 0.12, 'triangle', 0.12, 660); blip(audio, 495, 0.14, 'triangle', 0.08, 990); },
  swing(audio) { noise(audio, 0.12, 0.08, 2400); },
  hit(audio) { blip(audio, 140, 0.12, 'sawtooth', 0.14, 60); noise(audio, 0.1, 0.12, 700); },
  hurt(audio) { blip(audio, 220, 0.18, 'sawtooth', 0.14, 80); },
  wolf(audio) { blip(audio, 300, 0.5, 'sawtooth', 0.07, 520); },
  thunder(audio) { noise(audio, 0.9, 0.22, 220); },
  drink(audio) { blip(audio, 420, 0.08, 'sine', 0.09, 300); blip(audio, 380, 0.1, 'sine', 0.08, 260); },
  eat(audio) { blip(audio, 300, 0.1, 'sine', 0.1, 200); },
  build(audio) { noise(audio, 0.15, 0.14, 600); blip(audio, 200, 0.1, 'triangle', 0.1, 320); },
  win(audio) { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(audio, f, 0.22, 'triangle', 0.12), i * 130)); },
  lose(audio) { [330, 262, 196].forEach((f, i) => setTimeout(() => blip(audio, f, 0.3, 'sawtooth', 0.09), i * 180)); },
};
