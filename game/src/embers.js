// EMBERKEEPER — Penjaga Bara. Embers: the points. An ember is worth 100 x
// the keeper's live risk multiplier: a guttering flame pays more.
// Near the keeper they drift toward the flame like moths to a lamp.

import { ARENA_MARGIN, EMBER, HERO, VIEW_H, VIEW_W } from './config.js';
import { angle, range } from './random.js';

export class Embers {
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
      if (this.list.length >= EMBER.maxOnField) break;
      // Keep a little clear of the keeper so a fresh ember is never free.
      let x = 0;
      let y = 0;
      for (let tries = 0; tries < 12; tries++) {
        x = range(rng, ARENA_MARGIN + 20, VIEW_W - ARENA_MARGIN - 20);
        y = range(rng, ARENA_MARGIN + 84, VIEW_H - ARENA_MARGIN - 20);
        if (Math.hypot(x - hero.x, y - hero.y) > 130) break;
      }
      this.list.push({
        x,
        y,
        phase: rng() * Math.PI * 2,
        drift: angle(rng),
        driftSpeed: range(rng, 4, 14),
      });
    }
  }

  // Value of an ember right now: the keeper's live risk multiplier.
  valueAt(ember, hero) {
    return EMBER.baseValue * hero.multiplier;
  }

  update(dt, hero, time) {
    const out = [];
    for (const e of this.list) {
      e.phase += dt * 2.2;
      // Slow drift, then a pull toward the flame when close.
      e.x += Math.cos(e.drift) * e.driftSpeed * dt;
      e.y += Math.sin(e.drift) * e.driftSpeed * dt;
      const dx = hero.x - e.x;
      const dy = hero.y - e.y;
      const d = Math.hypot(dx, dy);
      if (d < HERO.magnetRadius && d > 1) {
        const pull = (1 - d / HERO.magnetRadius) * 190;
        e.x += (dx / d) * pull * dt;
        e.y += (dy / d) * pull * dt;
      }
      if (d < HERO.collectRadius) {
        out.push(e);
      }
    }
    if (out.length > 0) {
      const picked = new Set(out);
      this.list = this.list.filter((e) => !picked.has(e));
    }
    return out;
  }
}
