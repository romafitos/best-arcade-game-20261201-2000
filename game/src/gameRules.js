// POLLEN PANIC — Bee Rush. The rules of the game, pure logic with no
// drawing: title -> play -> game over, the bee's flight, pollen pickup,
// the carry multiplier, banking at the hive, stings, lives, waves, and the
// reason for every death. One rule: grab pollen, bank it at the hive.
// The longer the pollen chain you carry, the more every grain is worth.
import { ARENA, BEE, BOSS, HOUSE_SCORES, POLLEN, STREAK, WAVE_CLEAR_BONUS, carryMultiplier, haulValue, waveSpec } from './config.js';
import { FlowerField } from './flowerField.js';
import { createRandom } from './seededRandom.js';
import { DEATH_NAMES, dartHit, spawnWave, stingingWasp, updateDarts, updateWasps } from './waspBrains.js';

const TRAIL_SAMPLES = 160;

export function createGame(seed = 1) {
  const game = {
    seed,
    random: createRandom(seed),
    mode: 'title',
    time: 0,
    score: 0,
    best: 0,
    lives: BEE.startLives,
    wave: 1,
    banked: 0,
    bankGoal: 0,
    carry: [],
    bestHaul: 0,
    totalBanked: 0,
    stings: 0,
    streak: 1,
    bestStreak: 1,
    boss: null,
    darts: [],
    table: HOUSE_SCORES.map(([name, score]) => ({ name, score })),
    bee: { x: 0, z: 5, heading: Math.PI, invuln: 0 },
    path: [],
    wasps: [],
    field: new FlowerField(),
    popups: [],
    banner: null,
    events: [],
    deathCause: '',
  };
  return game;
}

function popup(game, text, x, z, color, size = 1) {
  game.popups.push({ text, x, z, color, size, ttl: 1.6, age: 0 });
}

function beginWave(game) {
  const spec = waveSpec(game.wave);
  game.bankGoal = spec.bankGoal;
  game.banked = 0;
  game.speedScale = spec.speedScale;
  game.wasps = spawnWave(spec, game.random);
  game.darts = [];
  game.field.reset(spec.golden, game.random);
  game.boss = null;
  if (spec.boss) {
    const health = BOSS.health + BOSS.healthPerVisit * (game.wave / BOSS.every - 1);
    game.boss = { health, maxHealth: health };
    game.banner = { text: 'QUEEN HORNET!', sub: 'BANK CHAINS TO HIT HER', ttl: 2.4 };
  } else {
    game.banner = { text: `WAVE ${game.wave}`, sub: `BANK ${spec.bankGoal} POLLEN`, ttl: 2.2 };
  }
  game.events.push('wave');
}

export function startGame(game) {
  const best = game.best;
  const table = game.table;
  Object.assign(game, createGame(game.seed + 1));
  game.best = best;
  game.table = table;
  game.mode = 'play';
  beginWave(game);
  game.events.push('start');
}

function moveBee(game, input, dt) {
  const bee = game.bee;
  const length = Math.hypot(input.dx, input.dz);
  if (length > 0.01) {
    const speed = Math.max(5, BEE.speed - BEE.speedLossPerPollen * game.carry.length);
    bee.x += (input.dx / length) * speed * dt;
    bee.z += (input.dz / length) * speed * dt;
    bee.heading = Math.atan2(-input.dx, -input.dz);
  }
  bee.x = Math.max(-ARENA.halfWidth, Math.min(ARENA.halfWidth, bee.x));
  bee.z = Math.max(-ARENA.halfDepth, Math.min(ARENA.halfDepth, bee.z));
  game.path.unshift({ x: bee.x, z: bee.z });
  if (game.path.length > TRAIL_SAMPLES) game.path.length = TRAIL_SAMPLES;
}

function bank(game) {
  if (!game.carry.length) return;
  const count = game.carry.length;
  const value = haulValue(game.carry, game.streak);
  game.score += value;
  game.banked += count;
  game.totalBanked += count;
  game.bestHaul = Math.max(game.bestHaul, value);
  const streakText = game.streak > 1 ? ` · STREAK x${game.streak}` : '';
  popup(game, `+${value.toLocaleString('en-US')}  x${count}${streakText}`, 0, -1, '#fff36b', 2.1);
  game.streak = Math.min(STREAK.max, game.streak + 1);
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  game.carry = [];
  game.events.push('bank');
  if (game.boss) {
    game.boss.health = Math.max(0, game.boss.health - count);
    popup(game, `QUEEN -${count}`, 0, -5, '#ff7ad9', 1.5);
    if (game.boss.health > 0) return;
    game.score += BOSS.clearBonus;
    popup(game, `QUEEN DOWN! +${BOSS.clearBonus}`, 0, 3, '#7dff6a', 1.6);
    game.wave += 1;
    game.events.push('clear');
    beginWave(game);
    return;
  }
  if (game.banked >= game.bankGoal) {
    const bonus = WAVE_CLEAR_BONUS * game.wave;
    game.score += bonus;
    popup(game, `WAVE CLEAR +${bonus}`, 0, 3, '#7dff6a', 1.2);
    game.wave += 1;
    game.events.push('clear');
    beginWave(game);
  }
}

function sting(game, wasp) {
  const bee = game.bee;
  game.lives -= 1;
  game.stings += 1;
  game.streak = 1;
  bee.invuln = BEE.invulnSeconds;
  if (game.carry.length) {
    popup(game, `HAUL LOST -${haulValue(game.carry).toLocaleString('en-US')}`, bee.x, bee.z, '#ff4d4d', 1.2);
  } else {
    popup(game, 'OUCH!', bee.x, bee.z, '#ff4d4d', 1);
  }
  game.carry = [];
  game.events.push('sting');
  if (game.lives <= 0) {
    game.mode = 'over';
    game.deathCause = DEATH_NAMES[wasp.kind];
    game.best = Math.max(game.best, game.score);
    recordScore(game);
    game.events.push('over');
  }
}

function recordScore(game) {
  game.table = game.table.filter((row) => row.name !== 'YOU' || row.score > game.score);
  game.table.push({ name: 'YOU', score: game.score, fresh: true });
  game.table.sort((a, b) => b.score - a.score);
  game.table = game.table.slice(0, 5).map((row) => ({ ...row, fresh: row.fresh && row.score === game.score }));
  game.rank = game.table.findIndex((row) => row.fresh) + 1;
}

function keepHiveSafe(game) {
  const safe = ARENA.hiveRadius + 1.3;
  for (const wasp of game.wasps) {
    if (wasp.kind === 'hornet' || wasp.kind === 'queen') continue;
    const d = Math.hypot(wasp.x, wasp.z);
    if (d < safe && d > 0.001) {
      wasp.x *= safe / d;
      wasp.z *= safe / d;
    }
  }
}

export function stepGame(game, input, dt) {
  game.time += dt;
  for (const p of game.popups) p.age += dt;
  game.popups = game.popups.filter((p) => p.age < p.ttl);
  if (game.banner) {
    game.banner.ttl -= dt;
    if (game.banner.ttl <= 0) game.banner = null;
  }
  if (game.mode !== 'play') return;
  const bee = game.bee;
  bee.invuln = Math.max(0, bee.invuln - dt);
  moveBee(game, input, dt);
  game.field.update(dt);
  if (game.carry.length < POLLEN.maxCarry) {
    const grain = game.field.harvestAt(bee.x, bee.z);
    if (grain) {
      game.carry.push(grain);
      game.events.push(grain.golden ? 'golden' : 'pickup');
      popup(game, `x${carryMultiplier(game.carry.length)}`, bee.x, bee.z, grain.golden ? '#ffb000' : '#fff36b', 0.9);
    }
  }
  if (Math.hypot(bee.x, bee.z) < ARENA.hiveRadius + 1.3) bank(game);
  updateWasps(game.wasps, bee, game.time, dt, game.speedScale, game.darts);
  game.darts = updateDarts(game.darts, dt);
  keepHiveSafe(game);
  if (bee.invuln <= 0) {
    const wasp = stingingWasp(game.wasps, bee, BEE.radius);
    const dart = wasp ? null : dartHit(game.darts, bee, BEE.radius);
    if (wasp) sting(game, wasp);
    else if (dart) { dart.life = 0; sting(game, { kind: 'dart' }); }
  }
}

export function atStake(game) {
  return haulValue(game.carry, game.streak);
}
