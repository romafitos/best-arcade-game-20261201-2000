// POLLEN PANIC — Bee Rush. Deterministic screenshot scenes. ?shot=NAME&seed=N
// plays the real rules forward with a scripted pilot from a fixed seed,
// freezes one frame and sets window.__shotReady for the capture tool:
//   rush  - wave 4, a 7-grain chain (x7) with a diver locking on, hornet out
//   title - the title card over a live meadow
//   bank  - the moment a big haul lands in the hive (+score pop)
//   over  - the game-over card with the final score and cause of death
import { POLLEN, haulValue } from './config.js';
import { createGame, startGame, stepGame } from './gameRules.js';

const DT = 1 / 60;

function pilot(game, greed) {
  const bee = game.bee;
  let target = { x: 0, z: 0 };
  if (game.carry.length < greed) {
    let best = Infinity;
    for (const flower of game.field.flowers) {
      if (!flower.ready) continue;
      const d = Math.hypot(flower.x - bee.x, flower.z - bee.z) - (flower.golden ? 6 : 0);
      if (d < best) { best = d; target = flower; }
    }
  }
  let dx = target.x - bee.x;
  let dz = target.z - bee.z;
  for (const wasp of game.wasps) {
    const d = Math.hypot(wasp.x - bee.x, wasp.z - bee.z);
    if (d < 4.5) { dx += ((bee.x - wasp.x) / d) * 7; dz += ((bee.z - wasp.z) / d) * 7; }
  }
  return { dx, dz };
}

function run(game, seconds, greed, immortal) {
  for (let t = 0; t < seconds; t += DT) {
    if (immortal) { game.lives = 3; game.bee.invuln = Math.max(game.bee.invuln, 0.05); }
    stepGame(game, pilot(game, greed), DT);
    game.events.length = 0;
  }
}

function toWave(game, wave) {
  let guard = 0;
  while (game.wave < wave && guard++ < 40000) run(game, DT * 30, 4, true);
}

export function buildShot(name, seed) {
  const game = createGame(seed);
  if (name === 'title') {
    game.best = 48250;
    startGame(game);
    run(game, 4, 3, true);
    game.mode = 'title';
    game.popups = [];
    return game;
  }
  startGame(game);
  toWave(game, 4);
  if (name === 'rush') {
    let guard = 0;
    while (guard++ < 20000) {
      run(game, DT, 7, true);
      const diverAiming = game.wasps.some((w) => w.kind === 'diver' && w.phase === 'aim');
      if (game.carry.length >= 7 && diverAiming && Math.hypot(game.bee.x, game.bee.z) > 7) break;
    }
    game.banner = null;
    game.popups = game.popups.slice(-2);
    game.lives = 2;
    return game;
  }
  if (name === 'bank') {
    let guard = 0;
    while (guard++ < 40000) {
      const haul = haulValue(game.carry);
      run(game, DT, POLLEN.maxCarry, true);
      if (game.popups.some((p) => p.text.startsWith('+') && p.age < 0.35) && haul >= 3000) break;
    }
    game.lives = 2;
    return game;
  }
  // over: fly greedy with no help until the wasps win.
  game.wave = Math.max(game.wave, 5);
  let guard = 0;
  while (game.mode === 'play' && guard++ < 200000) run(game, DT, 6, false);
  game.popups = [];
  return game;
}
