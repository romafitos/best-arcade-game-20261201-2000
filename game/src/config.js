// POLLEN PANIC — Bee Rush. Every tuning number in one place: arena size,
// bee speed, pollen values, the carry multiplier, wasp waves and timings.
// Change the feel here; no other file holds a magic number for balance.

export const ARENA = {
  halfWidth: 19,
  halfDepth: 12,
  hiveRadius: 2.6,
};

export const BEE = {
  speed: 11.5,
  speedLossPerPollen: 0.45,
  radius: 0.9,
  invulnSeconds: 1.6,
  startLives: 3,
};

export const POLLEN = {
  basePoints: 50,
  goldenPoints: 150,
  maxCarry: 10,
  pickupRadius: 1.5,
  trailGap: 0.85,
  regrowSeconds: 6,
};

// The carry multiplier IS the risk: banking N pollen pays every grain x N.
// Get stung while carrying and the whole haul is gone.
export function carryMultiplier(count) {
  return Math.max(1, count);
}

export function haulValue(grains) {
  const sum = grains.reduce((total, grain) => total + grain.points, 0);
  return sum * carryMultiplier(grains.length);
}

export const WASP = {
  scout: { radius: 0.8, speed: 4.2, turn: 2.4, points: 0 },
  diver: { radius: 0.85, speed: 3.0, dashSpeed: 22, aimSeconds: 1.1, dashSeconds: 0.7, restSeconds: 2.2 },
  hornet: { radius: 1.5, orbitRadius: 6.2, orbitSpeed: 0.55, wobble: 1.4 },
};

// Wave table: how many of each wasp, the pollen to bank to clear the wave,
// and how many flowers bloom golden. Past the table it keeps escalating.
export const WAVES = [
  { scouts: 2, divers: 0, hornets: 0, bankGoal: 6, golden: 0 },
  { scouts: 3, divers: 1, hornets: 0, bankGoal: 10, golden: 1 },
  { scouts: 3, divers: 2, hornets: 0, bankGoal: 14, golden: 2 },
  { scouts: 4, divers: 2, hornets: 1, bankGoal: 18, golden: 2 },
  { scouts: 4, divers: 3, hornets: 1, bankGoal: 22, golden: 3 },
  { scouts: 5, divers: 4, hornets: 2, bankGoal: 26, golden: 3 },
];

export function waveSpec(wave) {
  const index = Math.min(wave - 1, WAVES.length - 1);
  const extra = Math.max(0, wave - WAVES.length);
  const spec = WAVES[index];
  return {
    scouts: spec.scouts + extra,
    divers: spec.divers + Math.floor(extra / 2),
    hornets: spec.hornets + Math.floor(extra / 3),
    bankGoal: spec.bankGoal + extra * 4,
    golden: spec.golden,
    speedScale: 1 + 0.06 * (wave - 1),
  };
}

export const WAVE_CLEAR_BONUS = 500;

export const FLOWER_SPOTS = [
  [-15, -8], [-9, -9.5], [-2, -9.8], [6, -9.2], [13, -8.6], [16.5, -2],
  [16, 5.5], [10, 9.4], [2.5, 9.8], [-5.5, 9.5], [-12.5, 8.6], [-16.5, 2.5],
  [-10, -3.5], [9.5, -3.8], [10.5, 3.6], [-9.5, 4.2], [-4.5, -5.6], [4.5, 5.8],
];

export const COLORS = {
  sky: 0x8fd6ff,
  grass: 0x7ccf4a,
  grassDark: 0x5fb23a,
  path: 0xe9d29a,
  hive: 0xffb21c,
  hiveDark: 0xb86e0c,
  bee: 0xffd21f,
  beeStripe: 0x241a12,
  wing: 0xe8f7ff,
  scout: 0xff3b2f,
  diver: 0xff2e88,
  hornet: 0x9b30ff,
  pollen: 0xffe14a,
  golden: 0xff9d00,
  outline: 0x16110c,
};
