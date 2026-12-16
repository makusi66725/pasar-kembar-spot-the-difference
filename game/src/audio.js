// Pasar Kembar — procedural WebAudio sounds (no audio assets, works offline).
// Written by the Implementer role (Claude Sonnet via CLI) in the build swarm;
// integrated and tested by Wally. Every call is guarded: no AudioContext or a
// muted player means silence, never an exception in the game loop.

export class SoundKit {
  constructor() {
    try { this._ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { this._ctx = null; }
    this._muted = false;
  }

  unlock() {
    if (this._ctx?.state === 'suspended') this._ctx.resume();
  }

  setMuted(bool) { this._muted = !!bool; }

  _play(fn) {
    if (!this._ctx || this._muted) return;
    if (this._ctx.state === 'suspended') this._ctx.resume();
    fn(this._ctx);
  }

  _tone(freq, type, attack, sustain, release, gainPeak, startOffset = 0) {
    return (ctx) => {
      const t = ctx.currentTime + startOffset;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(gainPeak, t + attack);
      g.gain.setValueAtTime(gainPeak, t + attack + sustain);
      g.gain.linearRampToValueAtTime(0, t + attack + sustain + release);
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + attack + sustain + release + 0.01);
    };
  }

  found() {
    this._play((ctx) => {
      this._tone(880, 'sine', 0.01, 0.08, 0.15, 0.4)(ctx);
      this._tone(1320, 'sine', 0.01, 0.08, 0.2, 0.35, 0.12)(ctx);
    });
  }

  miss() {
    this._play((ctx) => {
      const t = ctx.currentTime;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.35, t);
      g.gain.linearRampToValueAtTime(0, t + 0.25);
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(140, t);
      o.frequency.linearRampToValueAtTime(80, t + 0.25);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.26);
    });
  }

  hint() {
    this._play(this._tone(1046, 'sine', 0.005, 0.03, 0.25, 0.18));
  }

  win() {
    const notes = [523, 659, 784, 1047];
    this._play((ctx) => {
      notes.forEach((f, i) => {
        this._tone(f, 'sine', 0.01, 0.08, 0.2, 0.38, i * 0.13)(ctx);
      });
    });
  }

  click() {
    this._play(this._tone(1200, 'square', 0.002, 0.01, 0.04, 0.12));
  }
}
