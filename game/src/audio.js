// audio.js — Letterfall's sounds, synthesized with the Web Audio API so the
// game ships no audio files: short blips for a catch, a chime for a cast
// word, a buzz for a word that is not in the list, and a little fanfare.
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // ensure creates the audio context on the first user gesture; browsers
  // refuse sound before one, so this is called from input handlers.
  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur, type, vol, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  catchTile() { this.tone(520, 0.08, 'sine', 0.12); }
  catchGold() {
    this.tone(880, 0.1, 'sine', 0.12);
    this.tone(1320, 0.14, 'sine', 0.1, 0.07);
  }
  catchSkull() { this.tone(140, 0.25, 'sawtooth', 0.1); }
  castWord() {
    this.tone(523, 0.1, 'triangle', 0.14);
    this.tone(659, 0.1, 'triangle', 0.14, 0.08);
    this.tone(784, 0.18, 'triangle', 0.14, 0.16);
  }
  invalid() { this.tone(160, 0.18, 'square', 0.07); }
  click() { this.tone(700, 0.05, 'sine', 0.08); }
  tick() { this.tone(980, 0.05, 'sine', 0.06); }
  gameOver() {
    this.tone(392, 0.16, 'triangle', 0.14);
    this.tone(330, 0.16, 'triangle', 0.14, 0.15);
    this.tone(262, 0.3, 'triangle', 0.14, 0.3);
  }
}
