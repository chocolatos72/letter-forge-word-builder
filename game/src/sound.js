// Letter Forge sounds, synthesized with the Web Audio API — no audio files, no
// network. Every call is guarded, and the audio context is only created on the
// first user gesture, so blocked or missing audio silently does nothing and can
// never break the game.
export function createSound() {
  let context = null;
  let muted = false;

  function audio() {
    if (muted) return null;
    try {
      if (context === null) {
        const AudioContext = window.AudioContext ?? window.webkitAudioContext;
        if (!AudioContext) return null;
        context = new AudioContext();
      }
      if (context.state === 'suspended') void context.resume();
      return context;
    } catch {
      return null;
    }
  }

  function note(when, frequency, length, type, volume) {
    const ctx = audio();
    if (ctx === null) return;
    try {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, when);
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(volume, when + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(when);
      oscillator.stop(when + length + 0.05);
    } catch {
      // A note that cannot play is skipped, never thrown.
    }
  }

  function tune(steps) {
    const ctx = audio();
    if (ctx === null) return;
    const start = ctx.currentTime + 0.01;
    steps.forEach(([frequency, length, type], index) => {
      note(start + index * 0.09, frequency, length, type, 0.12);
    });
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    click() {
      tune([[660, 0.06, 'triangle']]);
    },
    good() {
      tune([[523, 0.12, 'triangle'], [659, 0.12, 'triangle'], [784, 0.18, 'triangle']]);
    },
    great() {
      tune([[523, 0.1, 'triangle'], [659, 0.1, 'triangle'], [784, 0.1, 'triangle'], [1047, 0.22, 'triangle']]);
    },
    bad() {
      tune([[196, 0.16, 'sawtooth'], [147, 0.2, 'sawtooth']]);
    },
    tick() {
      tune([[880, 0.05, 'square']]);
    },
    fanfare() {
      tune([[523, 0.12, 'triangle'], [659, 0.12, 'triangle'], [784, 0.12, 'triangle'], [1047, 0.12, 'triangle'], [1319, 0.3, 'triangle']]);
    },
  };
}
