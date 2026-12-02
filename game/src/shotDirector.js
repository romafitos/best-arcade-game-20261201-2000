// POLLEN PANIC — Bee Rush. Deterministic screenshot scenes. ?shot=NAME&seed=N
// plays the real rules forward with a scripted pilot from a fixed seed,
// freezes one frame and sets window.__shotReady for the capture tool:
//   queen - boss wave 5: the Queen Hornet's dart ring, a 6+ grain chain at stake
//   title - the title card over a live meadow
//   swarm - wave 8: fourteen wasps hunting, a 10-grain haul far from the hive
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
  if (name === 'queen') {
    toWave(game, 5);
    // Fly the real boss fight forward until the Queen's first dart ring is
    // out, then pose the bee mid-run with a 7-grain chain (x7) heading home.
    let guard = 0;
    while (guard++ < 4000 && !(game.darts.length >= 8 && game.darts[0].life < 3.4)) run(game, DT, 3, true);
    game.boss.health = game.boss.maxHealth - 9;
    game.carry = [50, 50, 150, 50, 50, 150, 50].map((points) => ({ points, golden: points > 50 }));
    game.bee = { ...game.bee, x: -9.5, z: 5.5, heading: Math.atan2(9.5, -5.5) - Math.PI, invuln: 0 };
    game.path = Array.from({ length: 160 }, (_, i) => ({ x: -9.5 - i * 0.07, z: 5.5 + i * 0.045 }));
    game.score = 61250;
    game.streak = 2;
    game.lives = 2;
    game.banner = null;
    game.popups = [];
    return game;
  }
  if (name === 'swarm') {
    // Wave 8: the escalation the wave table promises, a full sky of scouts,
    // divers and hornets, with the bee greedy on a 10-grain chain far from home.
    toWave(game, 8);
    run(game, 2.5, POLLEN.maxCarry, true);
    game.carry = [50, 150, 50, 50, 150, 50, 50, 150, 50, 50].map((points) => ({ points, golden: points > 50 }));
    game.bee = { ...game.bee, x: 12.5, z: -6.5, invuln: 0 };
    game.path = Array.from({ length: 200 }, (_, i) => ({ x: 12.5 + Math.sin(i * 0.05) * 1.5 - i * 0.02, z: -6.5 + i * 0.05 }));
    game.score = 214750;
    game.streak = 3;
    game.lives = 1;
    game.banner = { text: `WAVE ${game.wave}`, sub: `${game.wasps.length} WASPS HUNTING · BANK ${game.bankGoal} POLLEN`, ttl: 2 };
    game.popups = [];
    return game;
  }
  toWave(game, 4);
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
  toWave(game, 6);
  let guard = 0;
  while (game.mode === 'play' && guard++ < 200000) run(game, DT, 6, false);
  game.popups = [];
  return game;
}
