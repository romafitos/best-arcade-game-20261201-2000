// EMBERKEEPER — Penjaga Bara. The lantern keeper: movement, the shrinking
// pool of light, and the flames that are the player's lives.

import { ARENA_MARGIN, COLORS, HERO, MULTIPLIER, VIEW_H, VIEW_W, ZONE } from './config.js';

export class Lantern {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = VIEW_W / 2;
    this.y = VIEW_H / 2 + 40;
    this.vx = 0;
    this.vy = 0;
    this.flames = HERO.maxFlames;
    this.light = HERO.lightStart;
    this.invuln = 0;
    this.flicker = 0;
    this.faceX = 0;
    this.faceY = -1;
    this.dead = false;
    this.deathCause = null;
  }

  lightRadius() {
    return HERO.lightMinRadius + this.light * HERO.lightSpan;
  }

  // Which risk zone a point stands in, by distance from the keeper:
  // 1 inside the light pool, 2 on its edge, 3 out in the deep dark.
  // Embers use this for their size; the score multiplier is the flame.
  zoneAt(x, y) {
    const d = Math.hypot(x - this.x, y - this.y);
    const r = this.lightRadius();
    if (d <= r * ZONE.edge) return 1;
    if (d >= r * ZONE.deep) return 3;
    return 2;
  }

  // The risk multiplier on screen right now: a guttering flame pays.
  get multiplier() {
    if (this.light < MULTIPLIER.highLight) return 3;
    if (this.light < MULTIPLIER.midLight) return 2;
    return 1;
  }

  update(dt, move, pointer, wave) {
    this.flicker += dt;
    if (this.invuln > 0) this.invuln -= dt;

    // Keyboard steers; holding the pointer drags the keeper toward it.
    let tx = 0;
    let ty = 0;
    if (move) {
      tx = move.x;
      ty = move.y;
    } else if (pointer.down && pointer.active) {
      const dx = pointer.x - this.x;
      const dy = pointer.y - this.y;
      const d = Math.hypot(dx, dy);
      if (d > 12) {
        tx = dx / d;
        ty = dy / d;
      }
    }
    this.vx += tx * HERO.accel * dt;
    this.vy += ty * HERO.accel * dt;
    const damp = Math.exp(-HERO.friction * dt);
    this.vx *= damp;
    this.vy *= damp;
    const speed = Math.hypot(this.vx, this.vy);
    const max = HERO.speed;
    if (speed > max) {
      this.vx = (this.vx / speed) * max;
      this.vy = (this.vy / speed) * max;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.x = Math.max(ARENA_MARGIN + 14, Math.min(VIEW_W - ARENA_MARGIN - 14, this.x));
    this.y = Math.max(ARENA_MARGIN + 58, Math.min(VIEW_H - ARENA_MARGIN - 14, this.y));
    if (speed > 24) {
      this.faceX = this.vx / speed;
      this.faceY = this.vy / speed;
    }

    // The flame always burns down. Higher waves burn it faster.
    const drain = HERO.drainPerSec + HERO.drainPerWave * (wave - 1);
    this.light -= drain * dt;
    if (this.light <= 0) {
      this.light = 0;
      this.dead = true;
      this.deathCause = 'flame';
    }
  }

  feed(amount) {
    this.light = Math.min(1, this.light + amount);
  }

  // A shadow touched the keeper. Returns false when no flame is left.
  hit() {
    if (this.invuln > 0 || this.dead) return true;
    this.flames -= 1;
    this.invuln = HERO.invulnSec;
    // A hit costs light too: the flame gutters.
    this.light = Math.max(0.12, this.light - 0.18);
    if (this.flames <= 0) {
      this.flames = 0;
      this.dead = true;
      this.deathCause = 'shadow';
      return false;
    }
    return true;
  }

  flameColors() {
    const out = [];
    for (let i = 0; i < HERO.maxFlames; i++) {
      out.push(i < this.flames ? COLORS.flame : COLORS.flameOut);
    }
    return out;
  }
}
