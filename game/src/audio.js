// Synthesised sound effects (WebAudio oscillators, no audio files): a soft
// thunk for gathering, a warm chord for crafting, a low snarl-hit for wolves.
// Silent until the first user gesture creates the context; M mutes.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') void ctx.resume();
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freq, dur, type, gain, when = 0) {
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(gain, ac.currentTime + when);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + dur);
      osc.connect(g).connect(ac.destination);
      osc.start(ac.currentTime + when);
      osc.stop(ac.currentTime + when + dur);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    gather() { tone(520, 0.09, 'triangle', 0.12); tone(780, 0.07, 'sine', 0.08, 0.05); },
    craft() { tone(330, 0.16, 'triangle', 0.14); tone(495, 0.18, 'triangle', 0.12, 0.09); tone(660, 0.22, 'sine', 0.1, 0.18); },
    hit() { tone(180, 0.12, 'square', 0.12); tone(120, 0.16, 'sawtooth', 0.08, 0.04); },
    hurt() { tone(110, 0.25, 'sawtooth', 0.16); tone(82, 0.3, 'square', 0.1, 0.05); },
    eat() { tone(440, 0.08, 'sine', 0.1); tone(587, 0.1, 'sine', 0.1, 0.07); },
    dawn() { tone(392, 0.3, 'sine', 0.1); tone(523, 0.35, 'sine', 0.1, 0.15); },
    dusk() { tone(220, 0.4, 'sine', 0.12); tone(165, 0.5, 'triangle', 0.1, 0.2); },
  };
}
