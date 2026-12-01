// EMBERKEEPER — Penjaga Bara. Shadows: the threat. Purple blobs with red
// eyes that drift in from the dark and hunt the keeper's light. One touch
// costs a flame; the reason for every death is always visible.

import { ARENA_MARGIN, SHADOW, VIEW_H, VIEW_W, WAVE } from './config.js';
import { angle, range } from './random.js';

export class Shadows {
  constructor() {
    this.list = [];
  }

  clear() {
    this.list = [];
  }

  get count() {
    return this.list.length;
  }

  spawn(rng, n, hero) {
    for (let i = 0; i < n; i++) {
      if (this.list.length >= SHADOW.maxCount) break;
      // Enter from the arena edge, as far from the keeper as possible.
      const side = Math.floor(rng() * 4);
      let x = 0;
      let y = 0;
      if (side === 0) {
        x = range(rng, ARENA_MARGIN, VIEW_W - ARENA_MARGIN);
        y = ARENA_MARGIN + 70;
      } else if (side === 1) {
        x = range(rng, ARENA_MARGIN, VIEW_W - ARENA_MARGIN);
        y = VIEW_H - ARENA_MARGIN;
      } else if (side === 2) {
        x = ARENA_MARGIN;
        y = range(rng, ARENA_MARGIN + 70, VIEW_H - ARENA_MARGIN);
      } else {
        x = VIEW_W - ARENA_MARGIN;
        y = range(rng, ARENA_MARGIN + 70, VIEW_H - ARENA_MARGIN);
      }
      if (Math.hypot(x - hero.x, y - hero.y) < 260) {
        // Too close to the flame: push it to the far edge instead.
        x = VIEW_W - x;
        y = VIEW_H - y;
      }
      this.list.push({
        x,
        y,
        r: SHADOW.radius * range(rng, 0.85, 1.25),
        wobble: angle(rng),
        wobbleSpeed: range(rng, 1.2, 2.4),
        speedJitter: range(rng, 0.85, 1.15),
      });
    }
  }

  update(dt, hero, wave, elapsedInWave) {
    // Shadows hurry a little the longer a wave drags on.
    const speed =
      SHADOW.baseSpeed +
      SHADOW.speedPerWave * (wave - 1) +
      Math.min(elapsedInWave * 0.35, WAVE.dragSpeedUp);
    for (const s of this.list) {
      s.wobble += s.wobbleSpeed * dt;
      const dx = hero.x - s.x;
      const dy = hero.y - s.y;
      const d = Math.hypot(dx, dy) || 1;
      const v = speed * s.speedJitter;
      const wx = Math.cos(s.wobble) * SHADOW.wobble * 14;
      const wy = Math.sin(s.wobble * 0.8) * SHADOW.wobble * 14;
      s.x += ((dx / d) * v + wx) * dt;
      s.y += ((dy / d) * v + wy) * dt;
      s.x = Math.max(ARENA_MARGIN - 10, Math.min(VIEW_W - ARENA_MARGIN + 10, s.x));
      s.y = Math.max(ARENA_MARGIN + 50, Math.min(VIEW_H - ARENA_MARGIN + 10, s.y));
    }
    // Gentle separation so shadows do not stack into one blob.
    for (let i = 0; i < this.list.length; i++) {
      for (let j = i + 1; j < this.list.length; j++) {
        const a = this.list[i];
        const b = this.list[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = SHADOW.separation;
        if (d > 0.01 && d < min) {
          const push = ((min - d) / 2) * 0.5;
          const nx = dx / d;
          const ny = dy / d;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
        }
      }
    }
  }

  // The first shadow touching the keeper, or null.
  touching(hero) {
    for (const s of this.list) {
      const d = Math.hypot(s.x - hero.x, s.y - hero.y);
      if (d < s.r + 14) return s;
    }
    return null;
  }
}
