// EMBERKEEPER — Penjaga Bara. All tuning numbers for the game live here.
// One place to change the feel: speeds, light drain, ember values, waves.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const ARENA_MARGIN = 46;

export const COLORS = {
  bgDeep: '#07070f',
  bgEdge: '#0a0a14',
  starDim: '#8f8fb8',
  dust: '#ffb347',
  emberSmall: '#ffd166',
  emberMid: '#ff9e3b',
  emberBig: '#ff5d3b',
  emberCore: '#fff3c4',
  shadowBody: '#2a1e4f',
  shadowEdge: '#4a2d7d',
  shadowEye: '#ff3b5c',
  flame: '#ffb347',
  flameHot: '#ffe9a8',
  flameOut: '#5c3a1e',
  hudText: '#ffffff',
  hudGold: '#ffd166',
  hudDanger: '#ffdd55',
  hudPanel: 'rgba(6, 6, 18, 0.62)',
  titleGold: '#ffcf5e',
};

export const HERO = {
  radius: 20,
  speed: 265,
  accel: 2400,
  friction: 6.5,
  // Light is 0..1. Radius on screen = LIGHT_MIN_R + light * LIGHT_SPAN.
  lightStart: 1.0,
  lightMinRadius: 118,
  lightSpan: 212,
  // Light drains every second, faster on higher waves.
  drainPerSec: 0.016,
  drainPerWave: 0.0045,
  // Each ember picked up feeds the flame a little.
  emberLightGain: 0.055,
  waveClearLightGain: 0.22,
  maxFlames: 3,
  invulnSec: 2.0,
  magnetRadius: 110,
  collectRadius: 30,
};

export const EMBER = {
  // Every ember is worth 100 x the keeper's risk multiplier (see
  // MULTIPLIER): letting the flame burn low pays, until it goes out.
  baseValue: 100,
  radii: { 1: 9, 2: 12, 3: 16 },
  baseCount: 7,
  perWave: 2,
  maxOnField: 26,
};

// The risk multiplier follows the flame, not the floor: a full bright
// flame is safe and pays x1; a guttering flame pays x2; a flame about to
// die pays x3. The player chooses, every second, how much risk to hold.
export const MULTIPLIER = {
  midLight: 0.6, // light below this -> x2
  highLight: 0.35, // light below this -> x3
};

// Zones are measured from the hero: how far outside the light pool the
// hero (and the ember) stands. Zone 3 is the deep dark: triple points.
export const ZONE = {
  edge: 1.0, // distance / lightRadius <= 1.0 -> zone 1 (inside light)
  deep: 1.45, // distance / lightRadius >= 1.45 -> zone 3 (deep dark)
};

export const SHADOW = {
  baseCount: 2,
  perWave: 1,
  maxCount: 14,
  baseSpeed: 62,
  speedPerWave: 11,
  radius: 26,
  wobble: 0.9,
  separation: 52,
};

export const WAVE = {
  clearBonus: 500,
  bonusPerWave: 250,
  // Shadows get a little faster the longer a wave drags on.
  dragSpeedUp: 4,
};

export const SCORE = {
  comboStep: 25, // +25 per pickup in an unbroken chain, capped below
  comboCap: 500,
  comboWindowSec: 4.0, // chain breaks if no pickup for this long
};

export const SHOT = {
  // Fixed simulation steps applied in ?shot= states so every render of
  // the same seed is the same frame, whatever the capture timing.
  playSteps: 150,
  playDt: 1 / 60,
};
