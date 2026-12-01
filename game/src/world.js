// EMBERKEEPER — Penjaga Bara. Game state: title, play, game over; waves,
// score, combo chains, the visible risk multiplier, and the deterministic
// ?shot= scenes the screenshots are taken from.

import { EMBER, HERO, SCORE, SHADOW, SHOT, WAVE } from './config.js';
import { Embers } from './embers.js';
import { Lantern } from './lantern.js';
import { mulberry32, seedFromString } from './random.js';
import { Shadows } from './shadows.js';

export const CAUSES = {
  flame: 'APIMU PADAM',
  shadow: 'DITELAN BAYANGAN',
};

export class World {
  constructor() {
    this.hero = new Lantern();
    this.embers = new Embers();
    this.shadows = new Shadows();
    this.state = 'title';
    this.score = 0;
    this.best = 0;
    this.wave = 1;
    this.combo = 0;
    this.bestCombo = 0;
    this.comboTimer = 0;
    this.embersCollected = 0;
    this.timeSurvived = 0;
    this.waveTime = 0;
    this.waveEmberTarget = 0;
    this.waveEmbersDone = 0;
    this.cause = null;
    this.rng = mulberry32(1);
    this.time = 0;
    this.frozen = false;
    this.events = [];
    this.best = this.loadBest();
  }

  loadBest() {
    try {
      const raw = window.localStorage.getItem('emberkeeper.best');
      const n = raw === null ? 0 : parseInt(raw, 10);
      return Number.isFinite(n) ? n : 0;
    } catch {
      return 0;
    }
  }

  saveBest() {
    try {
      window.localStorage.setItem('emberkeeper.best', String(this.best));
    } catch {
      // Storage unavailable (private mode, file://): best score just
      // does not persist. The game plays on.
    }
  }

  // The risk multiplier on screen right now: the keeper's flame.
  get multiplier() {
    return this.state === 'play' ? this.hero.multiplier : 1;
  }

  startRun(seed) {
    this.rng = mulberry32(seed >>> 0);
    this.hero.reset();
    this.embers.clear();
    this.shadows.clear();
    this.state = 'play';
    this.score = 0;
    this.wave = 1;
    this.combo = 0;
    this.bestCombo = 0;
    this.comboTimer = 0;
    this.embersCollected = 0;
    this.timeSurvived = 0;
    this.waveTime = 0;
    this.cause = null;
    this.events = [];
    this.beginWave();
  }

  beginWave() {
    this.waveTime = 0;
    this.waveEmbersDone = 0;
    this.waveEmberTarget = Math.min(
      EMBER.baseCount + EMBER.perWave * (this.wave - 1),
      EMBER.maxOnField,
    );
    this.embers.spawn(this.rng, this.waveEmberTarget, this.hero);
    const shadowCount = Math.min(
      SHADOW.baseCount + SHADOW.perWave * (this.wave - 1),
      SHADOW.maxCount,
    );
    this.shadows.spawn(this.rng, shadowCount, this.hero);
    this.events.push({ type: 'wave', wave: this.wave });
  }

  nextWave() {
    const bonus = WAVE.clearBonus + WAVE.bonusPerWave * (this.wave - 1);
    this.score += bonus;
    this.hero.feed(HERO.waveClearLightGain);
    this.wave += 1;
    this.events.push({ type: 'waveClear', bonus, wave: this.wave });
    this.beginWave();
  }

  step(dt, move, pointer) {
    if (this.state !== 'play' || this.frozen) return;
    this.time += dt;
    this.timeSurvived += dt;
    this.waveTime += dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    this.hero.update(dt, move, pointer, this.wave);

    const picked = this.embers.update(dt, this.hero, this.time);
    for (const ember of picked) {
      const value = this.embers.valueAt(ember, this.hero);
      const chainBonus = Math.min(this.combo * SCORE.comboStep, SCORE.comboCap);
      this.score += value + chainBonus;
      this.combo += 1;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.comboTimer = SCORE.comboWindowSec;
      this.embersCollected += 1;
      this.waveEmbersDone += 1;
      this.hero.feed(HERO.emberLightGain);
      this.events.push({ type: 'ember', value, combo: this.combo });
    }

    this.shadows.update(dt, this.hero, this.wave, this.waveTime);
    const touch = this.shadows.touching(this.hero);
    if (touch && this.hero.invuln <= 0) {
      const alive = this.hero.hit();
      this.combo = 0;
      this.comboTimer = 0;
      this.events.push({ type: 'hit', alive });
      if (!alive) {
        this.endRun('shadow');
        return;
      }
      // Knock the keeper away from the shadow that bit.
      const dx = this.hero.x - touch.x;
      const dy = this.hero.y - touch.y;
      const d = Math.hypot(dx, dy) || 1;
      this.hero.vx = (dx / d) * 340;
      this.hero.vy = (dy / d) * 340;
    }

    if (this.hero.dead) {
      this.endRun(this.hero.deathCause || 'flame');
      return;
    }

    if (this.waveEmbersDone >= this.waveEmberTarget) {
      this.nextWave();
    }
  }

  endRun(cause) {
    this.state = 'over';
    this.cause = cause;
    if (this.score > this.best) {
      this.best = this.score;
      this.saveBest();
    }
    this.events.push({ type: 'over', cause, score: this.score });
  }

  restart(seed) {
    this.startRun(seed);
  }

  // ---- Deterministic screenshot scenes (?shot=) -------------------------
  // Every shot builds its scene from a fixed seed and then steps the
  // world a fixed number of fixed-size steps, then freezes it. The same
  // seed always renders the same frame.

  setupShot(kind, seedText) {
    const seed = seedFromString(seedText);
    this.frozen = true;
    if (kind === 'start') {
      this.state = 'title';
      this.rng = mulberry32(seed);
      this.hero.reset();
      this.embers.clear();
      this.shadows.clear();
      this.embers.spawn(this.rng, 9, this.hero);
      this.shadows.spawn(this.rng, 3, this.hero);
      this.score = 0;
      this.wave = 1;
      return;
    }
    if (kind === 'end') {
      this.startRun(seed);
      // Stage a finished run: mid-wave score, then the flame goes out.
      this.score = 12480;
      this.wave = 3;
      this.embersCollected = 37;
      this.bestCombo = 9;
      this.timeSurvived = 87;
      this.hero.light = 0.02;
      this.hero.flames = 0;
      this.hero.dead = true;
      this.hero.deathCause = 'flame';
      this.endRun('flame');
      return;
    }
    // kind === 'play': a dramatic mid-wave moment.
    const wave = seedText === 'play:7' ? 5 : 3;
    this.startRun(seed);
    this.embers.clear();
    this.shadows.clear();
    // Hero with a guttering flame: x3 live on the multiplier.
    this.hero.x = 880;
    this.hero.y = 400;
    this.hero.light = 0.34;
    this.hero.flames = 2;
    this.score = 12480;
    this.embersCollected = 37;
    this.timeSurvived = 87;
    this.embers.spawn(this.rng, 12, this.hero);
    this.shadows.spawn(this.rng, 4 + wave, this.hero);
    // Step the world a fixed number of fixed steps so shadows close in
    // and embers drift, identically for every render of this seed.
    this.frozen = false;
    for (let i = 0; i < SHOT.playSteps; i++) {
      this.step(SHOT.playDt, null, { x: 0, y: 0, down: false, active: false });
      if (this.state !== 'play') break;
    }
    // If the staged steps killed the run, restage it alive: the cover
    // must show play, not a game over.
    if (this.state !== 'play') {
      this.state = 'play';
      this.hero.dead = false;
      this.hero.flames = 2;
      this.hero.light = 0.34;
    }
    // Pin the displayed wave after staging (staging may have cleared one).
    this.wave = wave;
    this.frozen = true;
  }
}
