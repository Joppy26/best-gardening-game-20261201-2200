// All sound is synthesised live with WebAudio: short oscillator tones, no audio files and no
// network. The context is created on the first user gesture, so the page stays silent until
// the player starts. M toggles mute.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context !== null) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, when, slideTo) {
    if (!ensure() || muted) return;
    try {
      if (context.state === 'suspended') void context.resume();
      const start = context.currentTime + when;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(1, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + dur + 0.05);
    } catch {
      // Sound is garnish: a failure here never stops the game.
    }
  }

  /** Called from a real gesture (click or key) so the browser allows sound. */
  function unlock() {
    ensure();
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  return {
    unlock,
    toggleMute,
    isMuted() {
      return muted;
    },
    click() {
      tone(660, 0.07, 'triangle', 0);
    },
    plant() {
      tone(300, 0.12, 'sine', 0, 180);
      tone(520, 0.1, 'sine', 0.08);
    },
    water() {
      tone(900, 0.22, 'sine', 0, 320);
      tone(700, 0.18, 'sine', 0.1, 260);
    },
    harvest() {
      tone(523, 0.09, 'triangle', 0);
      tone(659, 0.09, 'triangle', 0.09);
      tone(784, 0.14, 'triangle', 0.18);
    },
    coin() {
      tone(988, 0.08, 'square', 0);
      tone(1319, 0.16, 'square', 0.07);
    },
    error() {
      tone(160, 0.16, 'sawtooth', 0, 110);
    },
    day() {
      tone(392, 0.12, 'triangle', 0);
      tone(523, 0.12, 'triangle', 0.12);
      tone(659, 0.2, 'triangle', 0.24);
    },
    season() {
      tone(523, 0.12, 'triangle', 0);
      tone(659, 0.12, 'triangle', 0.12);
      tone(784, 0.12, 'triangle', 0.24);
      tone(1047, 0.26, 'triangle', 0.36);
    },
  };
}
