// WebAudio generated sound: engine hum, drift, boost, item and jingles. No assets.
export class AudioSys {
  constructor() { this.ctx = null; this.muted = false; this.engine = null; }
  ensure() {
    if (this.ctx || this.muted) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = this.ctx.createOscillator(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = 60; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0;
      o.connect(f).connect(g).connect(this.ctx.destination); o.start();
      this.engine = { o, g, f };
    } catch { this.ctx = null; }
  }
  setEngine(speed01, racing) {
    if (!this.engine) return;
    const t = this.ctx.currentTime;
    this.engine.o.frequency.setTargetAtTime(55 + speed01 * 165, t, 0.06);
    this.engine.f.frequency.setTargetAtTime(380 + speed01 * 900, t, 0.06);
    this.engine.g.gain.setTargetAtTime(racing && !this.muted ? 0.028 + speed01 * 0.03 : 0, t, 0.09);
  }
  tone(freq, dur, type = 'square', vol = 0.08, slide = 0, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  noise(dur, vol = 0.06, freq = 900) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime, len = this.ctx.sampleRate * dur;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.value = vol;
    src.connect(f).connect(g).connect(this.ctx.destination); src.start(t);
  }
  pickup() { this.tone(880, 0.12, 'square', 0.07, 660); this.tone(1320, 0.16, 'square', 0.06, 0, 0.08); }
  boost() { this.noise(0.45, 0.09, 1400); this.tone(220, 0.45, 'sawtooth', 0.06, 660); }
  spin() { this.tone(700, 0.5, 'square', 0.07, -520); }
  boom() { this.noise(0.5, 0.14, 220); this.tone(90, 0.5, 'sine', 0.14, -50); }
  bump() { this.noise(0.12, 0.07, 500); }
  count(go) { this.tone(go ? 1046 : 523, go ? 0.5 : 0.22, 'square', 0.09); }
  lap() { [784, 988, 1175].forEach((f, i) => this.tone(f, 0.18, 'square', 0.07, 0, i * 0.11)); }
  finish(win) { (win ? [523, 659, 784, 1046, 1318] : [392, 370, 349, 311]).forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.1, 0, i * 0.16)); }
  toggleMute() { this.muted = !this.muted; if (this.engine) this.engine.g.gain.value = 0; return this.muted; }
}
