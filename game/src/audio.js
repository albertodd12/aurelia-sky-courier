// Procedural WebAudio: engine hum tied to throttle, wind rush tied to
// speed, ring chime, cargo thud, stall warning and a landing fanfare.
// No audio files — everything is synthesised, so the game works offline.
export class FlightAudio {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain(); this.master.gain.value = 0.5;
    this.master.connect(ctx.destination);
    this.engine = ctx.createOscillator(); this.engine.type = 'sawtooth';
    this.engineFilter = ctx.createBiquadFilter(); this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 420;
    this.engineGain = ctx.createGain(); this.engineGain.gain.value = 0.0;
    this.engine.connect(this.engineFilter).connect(this.engineGain).connect(this.master);
    this.engine.start();
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    this.wind = ctx.createBufferSource(); this.wind.buffer = noise; this.wind.loop = true;
    this.windFilter = ctx.createBiquadFilter(); this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 900;
    this.windGain = ctx.createGain(); this.windGain.gain.value = 0.0;
    this.wind.connect(this.windFilter).connect(this.windGain).connect(this.master);
    this.wind.start();
  }
  update(plane) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const level = this.muted ? 0 : 1;
    this.engine.frequency.setTargetAtTime(52 + plane.throttle * 88, t, 0.08);
    this.engineGain.gain.setTargetAtTime(level * (0.015 + plane.throttle * 0.05), t, 0.1);
    this.windGain.gain.setTargetAtTime(level * Math.min(0.11, plane.speed / 1900), t, 0.15);
    this.windFilter.frequency.setTargetAtTime(500 + plane.speed * 6, t, 0.2);
  }
  tone(freq, dur, type = 'sine', gain = 0.16, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(); osc.type = type; osc.frequency.value = freq;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(gain, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(env).connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  ring() { this.tone(880, 0.28); this.tone(1318, 0.42, 'sine', 0.14, 0.09); }
  leg() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.16, i * 0.12)); }
  drop() { this.tone(392, 0.3, 'triangle', 0.14); this.tone(262, 0.5, 'triangle', 0.12, 0.14); }
  thud() { this.tone(72, 0.5, 'sine', 0.34); }
  stall() { this.tone(1180, 0.16, 'square', 0.05); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.7, 'triangle', 0.18, i * 0.16)); }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
