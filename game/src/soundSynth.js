// POLLEN PANIC — Bee Rush. Procedural WebAudio sound: a buzz under the
// wings, plinks that climb in pitch with the chain, a cash-register chord
// when the haul is banked, a sting crunch. No audio files. M mutes.

export class SoundSynth {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  wake() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) this.ctx = new AudioCtx();
  }

  tone(freq, duration, type = 'square', gain = 0.08, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + duration);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + duration);
  }

  play(event, game) {
    const chain = game.carry.length;
    if (event === 'pickup') this.tone(440 * Math.pow(1.122, chain), 0.12, 'triangle', 0.12);
    else if (event === 'golden') { this.tone(660, 0.1, 'triangle', 0.12); this.tone(990, 0.18, 'triangle', 0.1); }
    else if (event === 'bank') [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.18, 'square', 0.07), i * 55));
    else if (event === 'sting') this.tone(220, 0.35, 'sawtooth', 0.14, -160);
    else if (event === 'clear') [392, 523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'triangle', 0.1), i * 80));
    else if (event === 'over') this.tone(300, 0.9, 'sawtooth', 0.12, -240);
    else if (event === 'start') this.tone(520, 0.15, 'square', 0.08, 300);
  }
}
