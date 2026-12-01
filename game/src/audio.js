// EMBERKEEPER — Penjaga Bara. Procedural WebAudio sound effects: no audio
// files, every sound is an oscillator shaped in code. M toggles mute.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.drone = null;
    this.droneGain = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      return true;
    } catch {
      return false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.droneGain) this.droneGain.gain.value = this.muted ? 0 : 0.05;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // Ember pickup: a blip that climbs with the combo chain.
  ember(combo) {
    const base = 520 + Math.min(combo, 12) * 36;
    this.tone(base, 0.12, 'sine', 0.16, base * 1.6);
    this.tone(base * 2, 0.08, 'triangle', 0.05, base * 2.4);
  }

  // A shadow bite: a low thud plus a falling tone.
  hit() {
    this.tone(140, 0.22, 'sawtooth', 0.2, 55);
    this.tone(90, 0.3, 'sine', 0.25, 40);
  }

  // Wave cleared: a bright two-note chime.
  waveClear() {
    this.tone(660, 0.14, 'sine', 0.16);
    setTimeout(() => this.tone(990, 0.22, 'sine', 0.16), 110);
  }

  // Death: a slow descending line, then silence.
  death() {
    this.tone(330, 0.5, 'triangle', 0.2, 82);
    this.tone(165, 0.7, 'sine', 0.16, 55);
  }

  // Game over jingle: a short minor phrase.
  gameOver() {
    const notes = [392, 311, 262, 196];
    notes.forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.3, 'triangle', 0.14), i * 160);
    });
  }

  // Low drone while the keeper stands in the deep dark (x3 zone).
  setDanger(on) {
    if (!this.ensure()) return;
    if (on && !this.drone) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 58;
      lfo.type = 'sine';
      lfo.frequency.value = 5;
      lfoGain.gain.value = 0.02;
      gain.gain.value = this.muted ? 0 : 0.05;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      lfo.start();
      this.drone = osc;
      this.droneGain = gain;
      this.droneLfo = lfo;
    } else if (!on && this.drone) {
      try {
        this.drone.stop();
        this.droneLfo.stop();
      } catch {
        // Already stopped.
      }
      this.drone = null;
      this.droneGain = null;
      this.droneLfo = null;
    }
  }

  stopAll() {
    this.setDanger(false);
  }
}
