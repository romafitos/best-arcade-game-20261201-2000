// POLLEN PANIC — Bee Rush. Wasp behaviour, pure logic: red scouts steer
// toward the bee, pink divers lock on, show a red aim line, then dash
// straight down it, and purple hornets circle the hive so banking a big
// haul means timing your run past them. Every threat telegraphs itself.
import { ARENA, DART, WASP } from './config.js';

function edgeSpawn(random) {
  const side = Math.floor(random.next() * 4);
  const w = ARENA.halfWidth;
  const d = ARENA.halfDepth;
  if (side === 0) return { x: random.range(-w, w), z: -d };
  if (side === 1) return { x: random.range(-w, w), z: d };
  if (side === 2) return { x: -w, z: random.range(-d, d) };
  return { x: w, z: random.range(-d, d) };
}

export function spawnWave(spec, random) {
  const wasps = [];
  if (spec.boss) {
    wasps.push({ kind: 'queen', x: 0, z: -8, heading: 0, angle: -Math.PI / 2, timer: WASP.queen.volleySeconds, warn: 0 });
    spec = { ...spec, scouts: 2, divers: 1, hornets: 0 };
  }
  for (let i = 0; i < spec.scouts; i++) {
    wasps.push({ kind: 'scout', ...edgeSpawn(random), heading: random.range(0, Math.PI * 2) });
  }
  for (let i = 0; i < spec.divers; i++) {
    wasps.push({ kind: 'diver', ...edgeSpawn(random), heading: 0, phase: 'rest', timer: 1 + i * 0.8, aimX: 0, aimZ: 0 });
  }
  for (let i = 0; i < spec.hornets; i++) {
    wasps.push({ kind: 'hornet', x: 0, z: 0, heading: 0, angle: (i / Math.max(1, spec.hornets)) * Math.PI * 2 });
  }
  for (const wasp of wasps) wasp.radius = WASP[wasp.kind].radius;
  return wasps;
}

function clampArena(wasp) {
  wasp.x = Math.max(-ARENA.halfWidth - 1, Math.min(ARENA.halfWidth + 1, wasp.x));
  wasp.z = Math.max(-ARENA.halfDepth - 1, Math.min(ARENA.halfDepth + 1, wasp.z));
}

function steerScout(wasp, bee, dt, scale) {
  const want = Math.atan2(bee.x - wasp.x, bee.z - wasp.z);
  let delta = want - wasp.heading;
  delta = Math.atan2(Math.sin(delta), Math.cos(delta));
  wasp.heading += Math.max(-1, Math.min(1, delta)) * WASP.scout.turn * dt;
  const speed = WASP.scout.speed * scale;
  wasp.x += Math.sin(wasp.heading) * speed * dt;
  wasp.z += Math.cos(wasp.heading) * speed * dt;
}

function runDiver(wasp, bee, dt, scale) {
  const spec = WASP.diver;
  wasp.timer -= dt;
  if (wasp.phase === 'rest') {
    steerScout(wasp, bee, dt, (spec.speed / WASP.scout.speed) * scale);
    if (wasp.timer <= 0) {
      wasp.phase = 'aim';
      wasp.timer = spec.aimSeconds;
    }
  } else if (wasp.phase === 'aim') {
    wasp.aimX = bee.x;
    wasp.aimZ = bee.z;
    wasp.heading = Math.atan2(bee.x - wasp.x, bee.z - wasp.z);
    if (wasp.timer <= 0) {
      wasp.phase = 'dash';
      wasp.timer = spec.dashSeconds;
    }
  } else if (wasp.phase === 'dash') {
    wasp.x += Math.sin(wasp.heading) * spec.dashSpeed * dt;
    wasp.z += Math.cos(wasp.heading) * spec.dashSpeed * dt;
    if (wasp.timer <= 0) {
      wasp.phase = 'rest';
      wasp.timer = spec.restSeconds / scale;
    }
  }
}

function orbitHornet(wasp, time, dt, scale) {
  const spec = WASP.hornet;
  wasp.angle += spec.orbitSpeed * scale * dt;
  const r = spec.orbitRadius + Math.sin(time * 1.3 + wasp.angle) * spec.wobble;
  const nx = Math.cos(wasp.angle) * r;
  const nz = Math.sin(wasp.angle) * r * 0.8;
  wasp.heading = Math.atan2(nx - wasp.x, nz - wasp.z);
  wasp.x = nx;
  wasp.z = nz;
}

// The Queen circles wide and fires a ring of stinger darts; she flashes a
// warning ring for warnSeconds before each volley so it can be dodged.
function runQueen(wasp, bee, darts, dt, scale) {
  const spec = WASP.queen;
  wasp.angle += spec.orbitSpeed * scale * dt;
  wasp.x = Math.cos(wasp.angle) * spec.orbitRadius * 1.6;
  wasp.z = Math.sin(wasp.angle) * spec.orbitRadius * 0.95;
  wasp.heading = Math.atan2(bee.x - wasp.x, bee.z - wasp.z);
  wasp.timer -= dt;
  wasp.warn = wasp.timer < spec.warnSeconds ? 1 : 0;
  if (wasp.timer <= 0) {
    wasp.timer = spec.volleySeconds / scale;
    const twist = wasp.heading;
    for (let i = 0; i < spec.darts; i++) {
      const a = twist + (i / spec.darts) * Math.PI * 2;
      darts.push({ x: wasp.x, z: wasp.z, vx: Math.sin(a) * DART.speed, vz: Math.cos(a) * DART.speed, life: DART.life });
    }
  }
}

export function updateDarts(darts, dt) {
  for (const dart of darts) {
    dart.x += dart.vx * dt;
    dart.z += dart.vz * dt;
    dart.life -= dt;
  }
  return darts.filter((dart) => dart.life > 0 && Math.abs(dart.x) < ARENA.halfWidth + 3 && Math.abs(dart.z) < ARENA.halfDepth + 3);
}

export function dartHit(darts, bee, beeRadius) {
  return darts.find((dart) => Math.hypot(dart.x - bee.x, dart.z - bee.z) < DART.radius + beeRadius) || null;
}

export function updateWasps(wasps, bee, time, dt, scale, darts = []) {
  for (const wasp of wasps) {
    if (wasp.kind === 'scout') steerScout(wasp, bee, dt, scale);
    else if (wasp.kind === 'diver') runDiver(wasp, bee, dt, scale);
    else if (wasp.kind === 'queen') { runQueen(wasp, bee, darts, dt, scale); continue; }
    else orbitHornet(wasp, time, dt, scale);
    clampArena(wasp);
  }
}

// The wasp touching the bee, or null.
export function stingingWasp(wasps, bee, beeRadius) {
  for (const wasp of wasps) {
    if (Math.hypot(wasp.x - bee.x, wasp.z - bee.z) < wasp.radius + beeRadius) return wasp;
  }
  return null;
}

export const DEATH_NAMES = {
  scout: 'STUNG BY A RED SCOUT',
  diver: 'SKEWERED BY A DIVE WASP',
  hornet: 'SWATTED BY THE HIVE HORNET',
  queen: 'CRUSHED BY THE QUEEN HORNET',
  dart: "HIT BY THE QUEEN'S STINGER DART",
};
