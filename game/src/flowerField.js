// POLLEN PANIC — Bee Rush. The flower field rules: each flower holds one
// pollen ball until the bee takes it, then regrows. Golden blooms (the far
// ones, out by the hedges where wasps patrol) pay triple. Pure logic.
import { FLOWER_SPOTS, POLLEN } from './config.js';

export class FlowerField {
  constructor() {
    this.flowers = FLOWER_SPOTS.map(([x, z], index) => ({ index, x, z, ready: true, golden: false, regrow: 0 }));
  }

  reset(goldenCount, random) {
    for (const flower of this.flowers) {
      flower.ready = true;
      flower.regrow = 0;
      flower.golden = false;
    }
    this.bloomGolden(goldenCount, random);
  }

  bloomGolden(count, random) {
    const far = this.flowers
      .filter((flower) => !flower.golden)
      .sort((a, b) => Math.hypot(b.x, b.z) - Math.hypot(a.x, a.z))
      .slice(0, 8);
    for (let i = 0; i < count && far.length; i++) {
      const pick = far.splice(Math.floor(random.next() * far.length) % far.length, 1)[0];
      pick.golden = true;
    }
  }

  // Returns the pollen grain taken at (x, z), or null.
  harvestAt(x, z) {
    for (const flower of this.flowers) {
      if (!flower.ready) continue;
      if (Math.hypot(flower.x - x, flower.z - z) < POLLEN.pickupRadius) {
        flower.ready = false;
        flower.regrow = POLLEN.regrowSeconds;
        const golden = flower.golden;
        flower.golden = false;
        return { golden, points: golden ? POLLEN.goldenPoints : POLLEN.basePoints };
      }
    }
    return null;
  }

  update(dt) {
    for (const flower of this.flowers) {
      if (flower.ready) continue;
      flower.regrow -= dt;
      if (flower.regrow <= 0) flower.ready = true;
    }
  }
}
