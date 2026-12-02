// Synthesised sound effects for Letter Ladder, made with WebAudio only.
// No audio files, no network: every effect is a short oscillator envelope.
export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  /** Create the audio context on first use (browsers need a user gesture). */
  ensure() {
    if (this.context) return this.context;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      this.context = new Ctor();
    } catch {
      this.context = null;
    }
    return this.context;
  }

  /** One short tone: frequency in Hz, length in seconds, kind of wave, volume. */
  tone(freq, seconds, kind, volume, when) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + (when || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind || "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume || 0.12, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + seconds + 0.02);
    } catch {
      // Sound is decoration: never let it break the game.
    }
  }

  /** A rising two-note chime, used when a tile is picked. */
  click() {
    this.tone(520, 0.07, "triangle", 0.08);
  }

  /** A bright ascending arpeggio for a good word. */
  good() {
    this.tone(523, 0.09, "triangle", 0.12);
    this.tone(659, 0.09, "triangle", 0.12, 0.07);
    this.tone(784, 0.14, "triangle", 0.12, 0.14);
  }

  /** A bigger fanfare for a 6 or 7 letter word. */
  great() {
    this.tone(523, 0.1, "triangle", 0.12);
    this.tone(659, 0.1, "triangle", 0.12, 0.08);
    this.tone(784, 0.1, "triangle", 0.12, 0.16);
    this.tone(1047, 0.2, "triangle", 0.13, 0.24);
  }

  /** A low dull thud for a rejected word. */
  bad() {
    this.tone(160, 0.16, "sawtooth", 0.06);
    this.tone(110, 0.18, "sawtooth", 0.05, 0.05);
  }

  /** A climbing fanfare when a level is cleared. */
  levelUp() {
    const notes = [392, 523, 659, 784, 1047];
    notes.forEach((freq, i) => this.tone(freq, 0.16, "triangle", 0.12, i * 0.09));
  }

  /** A short tick when the clock is nearly out. */
  tick() {
    this.tone(880, 0.05, "square", 0.04);
  }

  /** A slow descending line for game over. */
  over() {
    const notes = [392, 330, 262, 196];
    notes.forEach((freq, i) => this.tone(freq, 0.22, "triangle", 0.1, i * 0.16));
  }
}
